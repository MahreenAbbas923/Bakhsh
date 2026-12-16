Write-Host 'Bakhsh local environment inspection'
[System.Environment]::OSVersion.VersionString
node --version
npm --version
git --version
psql --version
Get-Service *postgres*
docker --version
Get-PSDrive -PSProvider FileSystem
