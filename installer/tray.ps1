param(
  [int]$Port = 5000
)

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$ExePath = Join-Path $PSScriptRoot 'SmartHospital.exe'
$Url = "http://localhost:$Port"

$NotifyIcon = New-Object System.Windows.Forms.NotifyIcon
$NotifyIcon.Icon = [System.Drawing.SystemIcons]::Application
$NotifyIcon.Text = "Smart Hospital HIMS (Port $Port)"
$NotifyIcon.Visible = $true

$Menu = New-Object System.Windows.Forms.ContextMenuStrip

$ItemOpen = $Menu.Items.Add("Open Smart Hospital Web UI")
$ItemOpen.Add_Click({ Start-Process $Url })

$ItemDocs = $Menu.Items.Add("Open API Docs (/api/docs)")
$ItemDocs.Add_Click({ Start-Process "$Url/api/docs" })

$ItemSetup = $Menu.Items.Add("Run Setup Wizard (--setup)")
$ItemSetup.Add_Click({
  if (Test-Path $ExePath) {
    Start-Process $ExePath -ArgumentList '--setup'
  }
})

$ItemDiag = $Menu.Items.Add("Run DB Diagnostics (--diagnose)")
$ItemDiag.Add_Click({
  if (Test-Path $ExePath) {
    Start-Process cmd.exe -ArgumentList "/k `"$ExePath`" --diagnose"
  }
})

$Menu.Items.Add("-") | Out-Null

$ItemExit = $Menu.Items.Add("Close Tray Menu")
$ItemExit.Add_Click({
  $NotifyIcon.Visible = $false
  $NotifyIcon.Dispose()
  [System.Windows.Forms.Application]::Exit()
})

$NotifyIcon.ContextMenuStrip = $Menu
$NotifyIcon.ShowBalloonTip(3000, "Smart Hospital HIMS", "Running on $Url", [System.Windows.Forms.ToolTipIcon]::Info)
[System.Windows.Forms.Application]::Run()
