# Gemini 앱 창을 왼쪽 모니터 정해진 자리에 두고 맨 앞으로 올린 뒤, 맨 앞 창의 프로그램 이름을 알려 준다.
# 사용: powershell -NoProfile -ExecutionPolicy Bypass -File C:\LLM\starlantern\art\tools\fg.ps1
Add-Type @'
using System; using System.Runtime.InteropServices;
public class SLWin { [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int hh, uint f); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [StructLayout(LayoutKind.Sequential)] public struct LII { public uint cbSize; public uint dwTime; } [DllImport("user32.dll")] public static extern bool GetLastInputInfo(ref LII p);
  public static double Idle() { LII l = new LII(); l.cbSize = (uint)Marshal.SizeOf(l); GetLastInputInfo(ref l); return ((uint)Environment.TickCount - l.dwTime) / 1000.0; } }
'@
# 방금(6초 안) 누가 마우스나 키보드를 썼으면 사람이 PC를 쓰는 중일 수 있으니 건드리지 않는다
$idle = [SLWin]::Idle(); if ($idle -lt 6) { Write-Output ("BUSY 마지막 입력 뒤 {0:N1}초: 사람이 PC를 쓰는 중일 수 있음. 60초 뒤 다시" -f $idle); exit 3 }
$p = Get-Process -Name Gemini -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if (-not $p) { Write-Output 'FAIL Gemini 창 없음'; exit 1 }
$h = $p.MainWindowHandle
[void][SLWin]::ShowWindow($h, 9); Start-Sleep -Milliseconds 300
[void][SLWin]::SetWindowPos($h, [IntPtr]::Zero, 60, 30, 1700, 980, 0x0040); Start-Sleep -Milliseconds 300
[void][SLWin]::SetForegroundWindow($h); Start-Sleep -Milliseconds 700
$f = [SLWin]::GetForegroundWindow(); $procId = 0; [void][SLWin]::GetWindowThreadProcessId($f, [ref]$procId)
$n = (Get-Process -Id $procId -ErrorAction SilentlyContinue).ProcessName
if ($n -eq 'Gemini') { Write-Output 'OK 맨 앞 창: Gemini' } else { Write-Output "WAIT 맨 앞 창: $n (Gemini가 아님. 조금 뒤 다시)"; exit 2 }
