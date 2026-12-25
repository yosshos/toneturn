import json,subprocess,sys,time,os
w=int(sys.argv[1]); jobs=json.load(open('tmpk/jobs3.json'))
def free():
    return int(subprocess.run(['powershell','-NoProfile','-Command','[int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)'],capture_output=True,text=True).stdout.strip() or 0)
for i,j in enumerate(jobs):
    lock=f'tmpk/ll{i}'
    try: os.close(os.open(lock,os.O_CREAT|os.O_EXCL))
    except FileExistsError: continue
    while free()<1700: time.sleep(20)
    t=time.time(); r=subprocess.run(['node','--max-old-space-size=1100','tmpk/'+j[0]['s']+'.mjs',json.dumps(j)],capture_output=True,text=True,encoding='utf-8',errors='replace')
    open('tmpk/drive3.log','a').write(f"{time.strftime('%H:%M')} w{w} job{i} {j[0]['track']} L{j[0]['level']} T{j[0]['T']} {j[0].get('mod','')} {round(time.time()-t)}s rc{r.returncode} {r.stderr[-300:] if r.returncode else ''}\n")
