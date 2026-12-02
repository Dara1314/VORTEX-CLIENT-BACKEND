$sh = New-Object -ComObject WScript.Shell
$s = $sh.CreateShortcut('C:\Users\rosv2\Desktop\VORTEX CLIENT.lnk')
Write-Host "TargetPath: $($s.TargetPath)"
Write-Host "IconLocation: $($s.IconLocation)"

# Update shortcut to explicitly point to the new icon and target
$s.TargetPath = 'C:\Users\rosv2\VORTEX CLIENT\release\win-unpacked\VortexClient.exe'
$s.WorkingDirectory = 'C:\Users\rosv2\VORTEX CLIENT\release\win-unpacked'
$s.IconLocation = 'C:\Users\rosv2\VORTEX CLIENT\build\icon.ico,0'
$s.Save()

Write-Host "Updated shortcut with new icon: $($s.IconLocation)"
