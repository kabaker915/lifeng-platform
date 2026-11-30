Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
}
"@
$chrome = Get-Process chrome | Where-Object { $_.MainWindowHandle -ne 0 } | Sort-Object StartTime -Descending | Select-Object -First 1
if ($chrome) {
  [Win32]::ShowWindow($chrome.MainWindowHandle, 9) | Out-Null
  [Win32]::SetWindowPos($chrome.MainWindowHandle, [IntPtr](-1), 0, 0, 1600, 938, 0x0040) | Out-Null
  [Win32]::SetForegroundWindow($chrome.MainWindowHandle) | Out-Null
  "focused: $($chrome.MainWindowTitle)"
} else {
  "no chrome window"
}
