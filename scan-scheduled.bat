@echo off
cd /d "C:\Users\niels\Claude_Private\career-ops"
echo [%date% %time%] Starting career-ops scan... >> data\scan-log.txt
"C:\Program Files\nodejs\node.exe" scan.mjs >> data\scan-log.txt 2>&1
"C:\Program Files\nodejs\node.exe" scan-web.mjs >> data\scan-log.txt 2>&1
echo [%date% %time%] Scan complete. >> data\scan-log.txt
