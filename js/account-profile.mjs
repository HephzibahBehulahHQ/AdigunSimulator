export const PROFILE_TABLE = "adigun_simulator_profiles";
export const AVATAR_BUCKET = "adigun-simulator-avatars";
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const imageTypes = { "image/png":"png", "image/jpeg":"jpg", "image/webp":"webp" };
export async function validateAvatar(file) {
  const extension = imageTypes[file?.type];
  if (!extension || !Number.isInteger(file.size) || file.size < 12 || file.size > AVATAR_MAX_BYTES) throw new Error("profile-invalid-image");
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const png = bytes[0]===137 && bytes[1]===80 && bytes[2]===78 && bytes[3]===71 && bytes[4]===13 && bytes[5]===10 && bytes[6]===26 && bytes[7]===10;
  const jpeg = bytes[0]===255 && bytes[1]===216 && bytes[2]===255;
  const webp = String.fromCharCode(...bytes.slice(0,4))==="RIFF" && String.fromCharCode(...bytes.slice(8,12))==="WEBP";
  if (!(file.type==="image/png" ? png : file.type==="image/jpeg" ? jpeg : webp)) throw new Error("profile-invalid-image");
  return extension;
}
export function createAccountProfileStore(client, { getUserId, verifyAccess, randomId = () => crypto.randomUUID() } = {}) {
  async function access() {
    const initial=getUserId();
    if (!initial || !await verifyAccess()) throw new Error("profile-sign-in-required");
    const userId=getUserId();
    if (typeof userId!=="string" || !userId) throw new Error("profile-sign-in-required");
    if (userId!==initial) throw new Error("profile-account-changed");
    return userId;
  }
  const stillOwner=id=>{if(getUserId()!==id)throw new Error("profile-account-changed")};
  const checked=response=>{if(response.error)throw new Error("profile-unavailable");return response.data};
  const ownedPath=(path,id)=>typeof path==="string" && path.startsWith(id+"/") && !path.includes("..");
  return Object.freeze({
    async load() {
      const id=await access();
      const profile=checked(await client.from(PROFILE_TABLE).select("user_id,display_name,avatar_path,updated_at").eq("user_id",id).maybeSingle());
      stillOwner(id);
      if(profile && profile.user_id!==id)throw new Error("profile-account-changed");
      if(!profile)return {user_id:id,display_name:"",avatar_path:null,avatarBlob:null};
      let avatarBlob=null;
      if(ownedPath(profile.avatar_path,id)){
        const result=await client.storage.from(AVATAR_BUCKET).download(profile.avatar_path);
        stillOwner(id);
        if(!result.error && result.data instanceof Blob){
          try { await validateAvatar(result.data); avatarBlob=result.data; }
          catch { /* An invalid image must not prevent access to the profile name. */ }
          stillOwner(id);
        }
      }
      return {...profile,avatarBlob};
    },
    async save({displayName,avatarFile=null}) {
      const name=typeof displayName==="string"?displayName.trim():"";
      if(!name || name.length>80)throw new Error("profile-invalid-name");
      const startingUserId=getUserId();
      const extension=avatarFile?await validateAvatar(avatarFile):null;
      const id=await access();
      if(id!==startingUserId)throw new Error("profile-account-changed");
      const row={user_id:id,display_name:name};
      let uploaded=null;
      if(avatarFile){
        uploaded=id+"/"+randomId()+"."+extension;
        checked(await client.storage.from(AVATAR_BUCKET).upload(uploaded,avatarFile,{contentType:avatarFile.type,upsert:false,cacheControl:"0"}));
        stillOwner(id);
        row.avatar_path=uploaded;
      }
      // RLS checks the explicit stable user_id even if the SDK session changes during a request.
      const saved=checked(await client.from(PROFILE_TABLE).upsert(row,{onConflict:"user_id"}).select("user_id,display_name,avatar_path,updated_at").single());
      stillOwner(id);
      if(saved?.user_id!==id)throw new Error("profile-account-changed");
      return saved;
    }
  });
}
