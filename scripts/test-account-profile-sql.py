"""Actual PostgreSQL in an isolated disposable container; no shared provider or host mounts."""
import pathlib,subprocess,time
root=pathlib.Path(__file__).resolve().parents[1]
name='simulator-account-profile-isolation'
image='postgres:16-alpine@sha256:e7642ac3e515e24afb33f63eb6a21f3326e4c0ae6110129f5ef206ee48502c93'
base=['docker','--host=unix:///var/run/docker.sock']
def run(args,**kw):return subprocess.run(base+args,check=True,**kw)
run(['run','--rm','--detach','--name',name,'--network','none','--memory','256m','--cpus','1','--tmpfs','/var/lib/postgresql/data:rw','-e','POSTGRES_PASSWORD=disposable-test-only',image],stdout=subprocess.DEVNULL)
try:
 for _ in range(60):
  if subprocess.run(base+['exec',name,'pg_isready','-U','postgres'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode==0:break
  time.sleep(0.5)
 else:raise RuntimeError('PostgreSQL readiness timeout')
 for folder in ['supabase/migrations','tests']:run(['exec',name,'mkdir','-p','/work/'+folder])
 migration='supabase/migrations/20261220000100_adigun_simulator_private_profiles.sql'
 for p in ['supabase/migrations/20261122165339_adigun_simulator_product_accounts.sql',migration,'tests/account-profile-isolation.sql','tests/account-profile-existing-session-rollback.sql','supabase/profile-preflight.sql']:run(['cp',str(root/p),name+':/work/'+p])
 run(['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f','/work/tests/account-profile-isolation.sql'])
 for target in [migration,'supabase/profile-preflight.sql']:
  collision=subprocess.run(base+['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f','/work/'+target],capture_output=True,text=True)
  assert collision.returncode!=0 and ('already exists' in collision.stderr or 'collision' in collision.stderr),'Repeated migration/preflight must abort without overwriting'
 kept=run(['exec',name,'psql','-U','postgres','-At','-c','select count(*)=1 from public.adigun_simulator_profiles'],capture_output=True,text=True)
 assert kept.stdout.strip()=='t','Collision failure must preserve existing profile'
 missing=subprocess.run(base+['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f','/work/tests/account-profile-existing-session-rollback.sql'],capture_output=True,text=True)
 assert missing.returncode!=0 and 'Missing private owner-email settings' in missing.stderr,'Missing actual-owner settings must stop safely'
 settings="do $$ begin perform set_config('hb.acceptance.email_a','a@example.test',false);perform set_config('hb.acceptance.email_b','b@example.test',false);end $$;"
 revoked=subprocess.run(base+['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-c',settings,'-f','/work/tests/account-profile-existing-session-rollback.sql'],capture_output=True,text=True)
 assert revoked.returncode!=0 and 'Missing two existing registered owner accounts' in revoked.stderr,'Missing/revoked verified session must not be replaced or faked'
 print('PASS: migration collision preserves data; optional rollback validates existing actors and rejects missing settings/revoked sessions')
finally:run(['stop',name],stdout=subprocess.DEVNULL)
