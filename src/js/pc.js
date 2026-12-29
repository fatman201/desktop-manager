'use strict';
/* =====================================================================
   PC: the drives, folders and files of this computer, in the Files window.

   A place is written 'pc:' (This PC) or 'pc:C:\Users\...'. In the Windows
   app everything is real. A browser can't see the disk, so there the same
   window shows sample files, says so, and changes only the samples.
   Nothing is ever overwritten: a second file gets the name "x (2)".
   Deleting always means the Recycle Bin of Windows. Where a drive has none,
   for what is too big for the bin (Windows would delete it for good) and for
   the folders Windows itself needs, it is refused.
   ===================================================================== */
const PC=(()=>{
 /* ---- the real computer ---- */
 /* shared by both scripts below */
 const LIB=String.raw`function There($p){[IO.File]::Exists($p) -or [IO.Directory]::Exists($p)};
function Abs($p){if(-not ($p -match '^([A-Za-z]:\\|\\\\[^\\])')){throw (New-Object IO.DirectoryNotFoundException)};$p};
function Leaf($n){if(-not $n -or $n -match '[\\/:*?<>|\x22]' -or $n -match '^\.+$' -or $n -match '[. ]$'){throw 'badname'};$n};
function Free($d,$n,$dir){$x=[IO.Path]::Combine($d,$n);if(-not (There $x)){return $x};$e='';$b=$n;if(-not $dir){$e=[IO.Path]::GetExtension($n);$b=[IO.Path]::GetFileNameWithoutExtension($n)};$i=2;while($true){$x=[IO.Path]::Combine($d,$b+' ('+$i+')'+$e);if(-not (There $x)){return $x};$i++}};`;
 /* zip files. Names are UTF-8 or, from older programs, in the letters of the old Windows command line. Everything is written under a hidden name first and gets its real name at the end, so a stop or an error
    leaves nothing half done. A path inside a zip can't lead out of its folder. */
 const ZIP=String.raw`Add-Type -AssemblyName System.IO.Compression;Add-Type -AssemblyName System.IO.Compression.FileSystem;
$flag=[IO.Compression.ZipArchiveEntry].GetField('_generalPurposeBitFlag',[Reflection.BindingFlags]'Instance,NonPublic');$raw=[IO.Compression.ZipArchiveEntry].GetField('_storedEntryNameBytes',[Reflection.BindingFlags]'Instance,NonPublic');$oem=$null;try{$oem=[Text.Encoding]::GetEncoding([Globalization.CultureInfo]::CurrentCulture.TextInfo.OEMCodePage)}catch{};$strict=New-Object Text.UTF8Encoding $false,$true;$buf=New-Object byte[] 1048576;$clock=[Diagnostics.Stopwatch]::StartNew();
function Tell($n,$all){if($clock.ElapsedMilliseconds -gt 250){$clock.Restart();Say ('P'+$n+$u+$all)}};
function Arch($p){$q=Abs $p;if(-not [IO.File]::Exists($q)){throw (New-Object IO.FileNotFoundException)};
$f=[IO.File]::Open($q,'Open','Read','ReadWrite');try{$z=New-Object IO.Compression.ZipArchive $f,([IO.Compression.ZipArchiveMode]::Read),$false;[void]$z.Entries.Count;$z}catch{$f.Dispose();throw 'notzip'}};
function Title($e){if(-not $raw){return $e.FullName};$b=[byte[]]$raw.GetValue($e);try{return $strict.GetString($b)}catch{if($oem){return $oem.GetString($b)};return $e.FullName}};
function Steps($n){$o=@();foreach($x in ($n -split '[\\/]')){if($x -eq '' -or $x -eq '.'){continue};if($x -eq '..'){throw 'unsafe'};$x=$x -replace '[:*?<>|\x22\x00-\x1f]','_' -replace '[. ]$','_';if($x -match '^(con|prn|aux|nul|com\d|lpt\d)(\.|$)'){$x='_'+$x};$o+=$x};,$o};
function Hidden($d){$t=[IO.Path]::Combine($d,'~zip-'+[Guid]::NewGuid().ToString('N'));Say ('T'+$t);$t};
function Swap($from,$to){for($i=0;;$i++){try{if([IO.Directory]::Exists($from)){[IO.Directory]::Move($from,$to)}else{[IO.File]::Move($from,$to)};return}catch{if($i -ge 8){throw};Start-Sleep -Milliseconds 300}}};
function Sweep($t){if([IO.Path]::GetFileName($t) -notmatch '^~zip-[0-9a-f]{32}$'){throw 'unknown'};for($i=0;$i -lt 8;$i++){try{if([IO.Directory]::Exists($t)){[IO.Directory]::Delete($t,$true)}elseif([IO.File]::Exists($t)){[IO.File]::Delete($t)};return}catch{Start-Sleep -Milliseconds 300}}};
function Pour($in,$out,$max,$done,$all){$n=[int64]0;while(($k=$in.Read($buf,0,$buf.Length)) -gt 0){$n+=$k;if($max -ge 0 -and $n -gt $max){throw 'damaged'};$out.Write($buf,0,$k);Tell ($done+$n) $all};$n};
function Unpack($p,$here){$z=Arch $p;$dir=[IO.Path]::GetDirectoryName($p);$tmp=$null;try{
$all=[int64]0;$roots=@{};$deep=$true;$l=@();foreach($e in $z.Entries){$m=Title $e;$q=Steps $m;if(-not $q.Count){continue};$isdir=$m -match '[\\/]$';if($flag -and ([int]$flag.GetValue($e) -band 1)){throw 'locked'};$all+=$e.Length;$roots[$q[0]]=1;if($q.Count -eq 1 -and -not $isdir){$deep=$false};$l+=,@($e,$q,$isdir)};
if(-not $l.Count){throw 'emptyzip'};if($p -match '^[A-Za-z]:'){if((New-Object IO.DriveInfo $p.Substring(0,1)).AvailableFreeSpace -lt $all+50000000){throw 'space'}};
$zone=$null;try{$zone=Get-Content -LiteralPath $p -Stream Zone.Identifier -ErrorAction Stop}catch{};
$tmp=Hidden $dir;[void][IO.Directory]::CreateDirectory($tmp);$full=[IO.Path]::GetFullPath($tmp)+[IO.Path]::DirectorySeparatorChar;$done=[int64]0;
foreach($x in $l){$t=$tmp;foreach($k in $x[1]){$t=[IO.Path]::Combine($t,$k)};$t=[IO.Path]::GetFullPath($t);if(-not $t.StartsWith($full,[StringComparison]::OrdinalIgnoreCase)){throw 'unsafe'};
if($x[2]){[void][IO.Directory]::CreateDirectory($t);continue};$d=[IO.Path]::GetDirectoryName($t);[void][IO.Directory]::CreateDirectory($d);$t=Free $d ([IO.Path]::GetFileName($t)) $false;
$in=$x[0].Open();try{$out=[IO.File]::Open($t,'CreateNew');try{$n=Pour $in $out $x[0].Length $done $all}finally{$out.Dispose()}}catch [IO.InvalidDataException]{throw 'damaged'}finally{$in.Dispose()};if($n -ne $x[0].Length){throw 'damaged'};$done+=$n;
try{[IO.File]::SetLastWriteTime($t,$x[0].LastWriteTime.DateTime)}catch{};if($zone){try{Set-Content -LiteralPath $t -Stream Zone.Identifier -Value $zone -ErrorAction Stop}catch{}}};
$made=@();if($here -or ($deep -and $roots.Count -eq 1)){foreach($c in (New-Object IO.DirectoryInfo $tmp).GetFileSystemInfos()){$to=Free $dir $c.Name ($c -is [IO.DirectoryInfo]);Swap $c.FullName $to;$made+=$to}}else{$n=[IO.Path]::GetFileNameWithoutExtension($p).TrimEnd('. ');if(-not $n){$n='zip'};$to=Free $dir $n $true;Swap $tmp $to;$made+=$to};
return ($made -join $v)}finally{$z.Dispose();if($tmp){Sweep $tmp}}};
function Pack($dir,$name,$items){$l=New-Object Collections.Generic.List[object];$all=[int64]0;$q=New-Object Collections.Generic.Queue[object];$had=@{};foreach($p in $items){$p=(Abs $p).TrimEnd('\');if(-not (There $p)){throw (New-Object IO.FileNotFoundException)};$n=[IO.Path]::GetFileName($p);$b=$n;$e='';if([IO.File]::Exists($p)){$e=[IO.Path]::GetExtension($n);$b=[IO.Path]::GetFileNameWithoutExtension($n)};for($i=2;$had[$n];$i++){$n=$b+' ('+$i+')'+$e};$had[$n]=1;$q.Enqueue(@($p,$n))};
while($q.Count){$x=$q.Dequeue();$isdir=[IO.Directory]::Exists($x[0]);$f=if($isdir){New-Object IO.DirectoryInfo $x[0]}else{New-Object IO.FileInfo $x[0]};if(([int]$f.Attributes -band 1024) -and (Get-Item -LiteralPath $x[0] -Force).LinkType){continue};
if($isdir){$l.Add(@($f,($x[1]+'/'),$true));foreach($c in $f.GetFileSystemInfos()){$q.Enqueue(@($c.FullName,($x[1]+'/'+$c.Name)))}}else{$all+=$f.Length;$l.Add(@($f,$x[1],$false))}};
$tmp=Hidden $dir;try{$o=[IO.File]::Open($tmp,'CreateNew');try{$z=New-Object IO.Compression.ZipArchive $o,([IO.Compression.ZipArchiveMode]::Create),$false;try{$done=[int64]0;foreach($x in $l){$e=$z.CreateEntry($x[1],[IO.Compression.CompressionLevel]::Optimal);$w=$x[0].LastWriteTime;if($w.Year -ge 1980 -and $w.Year -lt 2107){$e.LastWriteTime=New-Object DateTimeOffset $w};if($x[2]){continue};
$in=[IO.File]::Open($x[0].FullName,'Open','Read','ReadWrite');try{$out=$e.Open();try{$done+=Pour $in $out -1 $done $all}finally{$out.Dispose()}}finally{$in.Dispose()}}}finally{$z.Dispose()}}finally{$o.Dispose()};
$to=Free $dir (Leaf $name) $false;Swap $tmp $to;return $to}finally{Sweep $tmp}};
function Run($a){switch($a[1]){
'look'{$z=Arch $a[2];try{$n=0;$s=[int64]0;$lock=0;$o=New-Object Collections.Generic.List[string];foreach($e in $z.Entries){if($flag -and ([int]$flag.GetValue($e) -band 1)){$lock=1};$m=Title $e;$d=$m -match '[\\/]$';if(-not $d){$n++;$s+=$e.Length};if($o.Count -lt 400){$o.Add((($m -replace '[\x00-\x1f]','_'),$(if($d){'d'}else{'f'}),$e.Length) -join $u)}};return ((@(([string]$n,[string]$s,[string]$lock) -join $u)+$o) -join $v)}finally{$z.Dispose()}}
'unpack'{return (Unpack (Abs $a[2]) ($a[3] -eq '1'))}
'pack'{return (Pack (Abs $a[2]) $a[3] $a[4..($a.Count-1)])}
'sweep'{Sweep (Abs $a[2]);return ''}
default{throw 'unknown'}}};`;
 const FS=String.raw`Add-Type -AssemblyName Microsoft.VisualBasic;$FF=[Microsoft.VisualBasic.FileIO.FileSystem];
function Ms($t){[int64][Math]::Floor(($t.Ticks-621355968000000000)/10000)};
function Row($f,$n){$at=[int]$f.Attributes;$d=($at -band 16) -ne 0;$z=0;if(-not $d){$z=$f.Length};($n,$(if($d){'d'}else{'f'}),$z,(Ms $f.LastWriteTimeUtc),$at) -join $u};
$known=@{};
function Known{if($known.Count){return};foreach($k in @(@('desk','Desktop'),@('docs','MyDocuments'),@('pics','MyPictures'),@('music','MyMusic'),@('video','MyVideos'),@('home','UserProfile'))){$known[$k[0]]=[Environment]::GetFolderPath($k[1])};
$d='';try{$d=(New-Object -ComObject Shell.Application).Namespace('shell:Downloads').Self.Path}catch{};if(-not $d){$d=[IO.Path]::Combine($known['home'],'Downloads')};$known['dl']=$d};
function Guard($p){Known;$q=$p.TrimEnd('\');if($q.Length -le 2 -or $q -match '^\\\\[^\\]+\\[^\\]+$'){throw 'protected'};
$w=[Environment]::GetEnvironmentVariable('windir');if($w -and (($q+'\') -like ($w+'\*'))){throw 'protected'};
foreach($x in @($w,[Environment]::GetEnvironmentVariable('ProgramFiles'),[Environment]::GetEnvironmentVariable('ProgramFiles(x86)'),[Environment]::GetEnvironmentVariable('ProgramData'),[Environment]::GetEnvironmentVariable('PUBLIC'))+@($known.Values)){if($x -and ($x.TrimEnd('\')+'\').StartsWith($q+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'protected'}}};
$cap=@{};
function Rb{if('Dm.Rb' -as [type]){return};if([IntPtr]::Size -ne 8){throw 'bin'};Add-Type -Namespace Dm -Name Rb -MemberDefinition ('[DllImport(~shell32.dll~)] public static extern int SHQueryRecycleBinW(IntPtr r,long[] b);[DllImport(~shell32.dll~)] public static extern int SHEmptyRecycleBinW(IntPtr h,IntPtr r,uint f);' -replace '~',[string][char]34)};
function Cap($p){$r=$p.Substring(0,2)+'\';if($cap.ContainsKey($r)){return $cap[$r]};$c=[int64]((New-Object IO.DriveInfo $r).TotalSize/20);$k='Software\Microsoft\Windows\CurrentVersion\';try{
Add-Type -Namespace Dm -Name Vol -MemberDefinition ('[DllImport(~kernel32.dll~,CharSet=CharSet.Unicode)] public static extern bool GetVolumeNameForVolumeMountPointW(string m,System.Text.StringBuilder b,int n);' -replace '~',[string][char]34);
$b=New-Object Text.StringBuilder 100;if([Dm.Vol]::GetVolumeNameForVolumeMountPointW($r,$b,100) -and $b.ToString() -match '\{[0-9A-Fa-f-]+\}'){$q=[Microsoft.Win32.Registry]::CurrentUser.OpenSubKey($k+'Explorer\BitBucket\Volume\'+$matches[0]);if($q){$m=$q.GetValue('MaxCapacity');if($null -ne $m){$c=[int64]$m*1048576};if($q.GetValue('NukeOnDelete') -eq 1){$c=[int64]0};$q.Close()}}}catch{};
foreach($h in @([Microsoft.Win32.Registry]::CurrentUser,[Microsoft.Win32.Registry]::LocalMachine)){try{$q=$h.OpenSubKey($k+'Policies\Explorer');if($q){if($q.GetValue('NoRecycleFiles') -eq 1){$c=[int64]0};$q.Close()}}catch{}};$cap[$r]=$c;$c};
function Fits($p){$c=Cap $p;if($c -le 0){throw 'nobin'};if([IO.File]::Exists($p)){if((New-Object IO.FileInfo $p).Length -gt $c){throw 'toobig'};return};
$s=[int64]0;$q=New-Object Collections.Generic.Queue[string];$q.Enqueue($p);while($q.Count){$d=$q.Dequeue();try{foreach($f in (New-Object IO.DirectoryInfo $d).EnumerateFileSystemInfos()){$at=[int]$f.Attributes;if($at -band 16){if(-not ($at -band 1024)){$q.Enqueue($f.FullName)}}else{$s+=$f.Length}}}catch{};if($s -gt $c){throw 'toobig'}}};
function Each($l,[scriptblock]$do){$ok=0;$bad=@();foreach($p in $l){try{[void](& $do $p);$ok++}catch{$bad+=((Why $_)+$u+[IO.Path]::GetFileName($p))}};(@([string]$ok)+$bad) -join $v};
function Put($p,$to,$cut){[void](Abs $p);$dir=[IO.Directory]::Exists($p);if(-not (There $p)){throw (New-Object IO.FileNotFoundException)};$p=$p.TrimEnd('\');
if($dir -and ($to.TrimEnd('\')+'\').StartsWith($p+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'inside'};
if($cut){Guard $p;if([IO.Path]::GetDirectoryName($p).TrimEnd('\') -eq $to.TrimEnd('\')){return}};
$t=Free $to ([IO.Path]::GetFileName($p)) $dir;
if($cut){if($dir){$FF::MoveDirectory($p,$t)}else{$FF::MoveFile($p,$t)}}else{if($dir){$FF::CopyDirectory($p,$t)}else{$FF::CopyFile($p,$t)}}};
Add-Type -AssemblyName System.Drawing;
function Thumb($a){$p=Abs $a[2];$f=New-Object IO.FileInfo $p;if(([int]$f.Attributes -band 0x441000) -or $f.Length -gt 40000000){return ''};$m=New-Object IO.MemoryStream;
if($a[3] -eq 'icon'){$i=[Drawing.Icon]::ExtractAssociatedIcon($p);if(-not $i){return ''};$b=$i.ToBitmap();$b.Save($m,[Drawing.Imaging.ImageFormat]::Png);$b.Dispose();$i.Dispose();return ('png,'+[Convert]::ToBase64String($m.ToArray()))};
$s=[IO.File]::Open($p,'Open','Read','ReadWrite');try{$i=[Drawing.Image]::FromStream($s,$false,$false);$k=[Math]::Min(1,160/[Math]::Max($i.Width,$i.Height));$w=[Math]::Max(1,[int]($i.Width*$k));$h=[Math]::Max(1,[int]($i.Height*$k));$b=New-Object Drawing.Bitmap $w,$h;$g=[Drawing.Graphics]::FromImage($b);$g.InterpolationMode='HighQualityBicubic';$g.DrawImage($i,0,0,$w,$h);$r=0;if($i.PropertyIdList -contains 274){$r=$i.GetPropertyItem(274).Value[0]};if($r -eq 6){$b.RotateFlip('Rotate90FlipNone')}elseif($r -eq 3){$b.RotateFlip('Rotate180FlipNone')}elseif($r -eq 8){$b.RotateFlip('Rotate270FlipNone')};$b.Save($m,[Drawing.Imaging.ImageFormat]::Png);$g.Dispose();$b.Dispose();$i.Dispose()}finally{$s.Dispose()};return ('png,'+[Convert]::ToBase64String($m.ToArray()))};
function Run($a){switch($a[1]){
'places'{Known;$o=@();foreach($k in $known.Keys){if($known[$k] -and [IO.Directory]::Exists($known[$k])){$o+=($k+$u+$known[$k])}};
foreach($d in [IO.DriveInfo]::GetDrives()){$t=[string]$d.DriveType;$l='';$s=0;$f=0;if($t -ne 'Network'){try{if(-not $d.IsReady){if($t -eq 'Fixed'){continue}}else{$l=$d.VolumeLabel;$s=$d.TotalSize;$f=$d.TotalFreeSpace}}catch{}};$o+=(('*',$d.Name,$l,$t,$s,$f) -join $u)};return ($o -join $v)}
'list'{$p=Abs $a[2];$o=New-Object Collections.Generic.List[string];$n=0;foreach($f in (New-Object IO.DirectoryInfo $p).EnumerateFileSystemInfos()){if($a[3] -ne '1' -and ([int]$f.Attributes -band 6)){continue};try{$o.Add((Row $f $f.Name))}catch{};if(++$n -ge 8000){break}};return ($o -join $v)}
'find'{$p=Abs $a[2];$o=New-Object Collections.Generic.List[string];$w=[Diagnostics.Stopwatch]::StartNew();$q=New-Object Collections.Generic.Queue[string];$q.Enqueue($p);$full=0;
while($q.Count -and -not $full){$d=$q.Dequeue();try{foreach($f in (New-Object IO.DirectoryInfo $d).EnumerateFileSystemInfos()){$at=[int]$f.Attributes;if($at -band 6){continue};if($f.Name.IndexOf($a[3],[StringComparison]::CurrentCultureIgnoreCase) -ge 0){$o.Add((Row $f $f.FullName))};if(($at -band 16) -and -not ($at -band 1024)){$q.Enqueue($f.FullName)};if($o.Count -ge 300 -or $w.ElapsedMilliseconds -gt 8000){$full=1;break}}}catch{}};return ((@([string]$full)+$o) -join $v)}
'mkdir'{$x=Free (Abs $a[2]) (Leaf $a[3]) $true;[void][IO.Directory]::CreateDirectory($x);return $x}
'text'{$x=Free (Abs $a[2]) (Leaf $a[3]) $false;([IO.File]::Open($x,'CreateNew')).Dispose();return $x}
'rename'{$p=(Abs $a[2]).TrimEnd('\');Guard $p;$x=[IO.Path]::Combine([IO.Path]::GetDirectoryName($p),(Leaf $a[3]));$same=$x -eq $p;if($x -ceq $p){return $x};if((There $x) -and -not $same){throw 'taken'};
if([IO.Directory]::Exists($p)){if($same){$y=$p+'~'+[Guid]::NewGuid().ToString('N').Substring(0,6);[IO.Directory]::Move($p,$y);[IO.Directory]::Move($y,$x)}else{[IO.Directory]::Move($p,$x)}}else{[IO.File]::Move($p,$x)};return $x}
'copy'{$to=Abs $a[2];return (Each $a[3..($a.Count-1)] {param($p) Put $p $to $false})}
'move'{$to=Abs $a[2];return (Each $a[3..($a.Count-1)] {param($p) Put $p $to $true})}
'bin'{return (Each $a[2..($a.Count-1)] {param($p) [void](Abs $p);Guard $p;if($p[0] -eq '\' -or [string](New-Object IO.DriveInfo $p.Substring(0,1)).DriveType -ne 'Fixed'){throw 'nobin'};if(-not (There $p)){throw (New-Object IO.FileNotFoundException)};Fits $p;if([IO.Directory]::Exists($p)){$FF::DeleteDirectory($p,'OnlyErrorDialogs','SendToRecycleBin')}else{$FF::DeleteFile($p,'OnlyErrorDialogs','SendToRecycleBin')}})}
'sort'{$d=Abs $a[2];$t=[IO.Path]::Combine($d,(Leaf $a[3]));$new='0';if([IO.File]::Exists($t)){throw 'taken'};if(-not [IO.Directory]::Exists($t)){[void][IO.Directory]::CreateDirectory($t);$new='1'};$o=New-Object Collections.Generic.List[string];$o.Add($new);$ok=0;
foreach($n in $a[4..($a.Count-1)]){try{$p=[IO.Path]::Combine($d,(Leaf $n));if(-not [IO.File]::Exists($p)){throw (New-Object IO.FileNotFoundException)};$x=Free $t $n $false;[IO.File]::Move($p,$x);$ok++;$o.Add(('1',$n,[IO.Path]::GetFileName($x)) -join $u)}catch{$o.Add(('0',$n,(Why $_)) -join $u)}};
if(-not $ok -and $new -eq '1'){try{[IO.Directory]::Delete($t)}catch{}};return ($o -join $v)}
'unsort'{$d=Abs $a[2];$t=[IO.Path]::Combine($d,(Leaf $a[3]));$o=New-Object Collections.Generic.List[string];$o.Add('0');for($i=5;$i+1 -lt $a.Count;$i+=2){try{$p=[IO.Path]::Combine($t,(Leaf $a[$i+1]));if(-not [IO.File]::Exists($p)){throw (New-Object IO.FileNotFoundException)};$x=Free $d (Leaf $a[$i]) $false;[IO.File]::Move($p,$x);$o.Add(('1',$a[$i],[IO.Path]::GetFileName($x)) -join $u)}catch{$o.Add(('0',$a[$i],(Why $_)) -join $u)}};
if($a[4] -eq '1' -and [IO.Directory]::Exists($t)){try{[IO.Directory]::Delete($t)}catch{}};return ($o -join $v)}
'thumb'{return (Thumb $a)}
'binlook'{Rb;[long[]]$b=24,0,0;if([Dm.Rb]::SHQueryRecycleBinW([IntPtr]::Zero,$b) -ne 0){throw 'bin'};return ([string]$b[2]+$u+[string]$b[1])}
'binempty'{Rb;$h=[Dm.Rb]::SHEmptyRecycleBinW([IntPtr]::Zero,[IntPtr]::Zero,7);if($h -ne 0 -and $h -ne -2147418113){throw 'bin'};return ''}
default{throw 'unknown'}}};`;
 const row=r=>{const[n,k,z,at,a]=r.split('\x1f');return{n,dir:k=='d',z:+z,at:+at,hid:!!(+a&2)}},rows=s=>s.split('\x1e').filter(Boolean);
 const real=()=>{const h=Psh(LIB+FS+PSH_LOOP,{idle:120000,share:true}),pics=Psh(LIB+FS+PSH_LOOP,{idle:20000}),jobs=Psh(LIB+FS+PSH_LOOP,{idle:20000});let tmp='';const zips=Psh(LIB+ZIP+PSH_LOOP,{idle:20000,line:l=>{if(l[0]=='T')tmp=l.slice(1);else if(l[0]=='P'){const[n,all]=l.slice(1).split('\x1f');progress(+n,+all)}}}),looks=Psh(LIB+ZIP+PSH_LOOP,{idle:20000});   /* long copies and pictures never hold up opening a folder */
  const each=s=>{const[n,...bad]=rows(s);return{n:+n,bad:bad.map(b=>{const[c,x]=b.split('\x1f');return{c,x}})}};
  /* made: the folder is new   ok: [name before, name after]   bad: like above */
  const sorted=s=>{const[made,...l]=s.split('\x1e').map(x=>x.split('\x1f'));return{made:made[0]=='1',ok:l.filter(x=>x[0]=='1').map(x=>[x[1],x[2]]),bad:l.filter(x=>x[0]!='1').map(x=>({x:x[1],c:x[2]}))}};
  return{places:async()=>{const o={known:{},drives:[]};for(const r of rows(await h.ask('places'))){const f=r.split('\x1f');if(f[0]=='*')o.drives.push({p:f[1],l:f[2],t:f[3],size:+f[4],free:+f[5]});else o.known[f[0]]=f[1]}return o},
   list:async(p,hid)=>rows(await h.ask('list',[p,hid?1:0])).map(row),
   find:async(p,q)=>{const[full,...l]=rows(await jobs.ask('find',[p,q]));return{full:full=='1',l:l.map(row).map(f=>({...f,p:f.n,n:base(f.n)}))}},
   mkdir:(p,n)=>h.ask('mkdir',[p,n]),text:(p,n)=>h.ask('text',[p,n]),rename:(p,n)=>h.ask('rename',[p,n]),
   put:async(op,to,l)=>each(await jobs.ask(op,[to,...l],0)),bin:async l=>each(await jobs.ask('bin',l,0)),
   /* the whole Recycle Bin: how many things, how large; emptying it can't be undone */
   binlook:async()=>{const[n,z]=(await jobs.ask('binlook',[],60000)).split('\x1f');return{n:+n,z:+z}},binempty:()=>jobs.ask('binempty',[],0),
   sort:async(d,f,l)=>sorted(await jobs.ask('sort',[d,f,...l],0)),unsort:async(d,f,made,l)=>sorted(await jobs.ask('unsort',[d,f,made?1:0,...l.flat()],0)),
   thumb:async(p,k)=>{const s=await pics.ask('thumb',[p,k]);return/^png,[A-Za-z0-9+/=]+$/.test(s)?'data:image/png;base64,'+s.slice(4):''},open:p=>WinApp.openFile(p),
   zlook:async p=>{const[h1,...l]=rows(await looks.ask('look',[p],120000)),[n,z,lock]=h1.split('\x1f');return{n:+n,z:+z,lock:lock=='1',l:l.map(x=>{const[n,k,z]=x.split('\x1f');return{n,dir:k=='d',z:+z}})}},
   unzip:async(p,here)=>rows(await zips.ask('unpack',[p,here?1:0],0)),zip:(d,n,l)=>zips.ask('pack',[d,n,...l],0),
   async zstop(){zips.stop();const x=tmp;tmp='';if(!x)return;await new Promise(r=>setTimeout(r,700));await zips.ask('sweep',[x]).catch(()=>{})}}};

 /* ---- the samples a browser shows ---- */
 const sample=()=>{const D=(n,k,at=9)=>({n,dir:true,k,at:Date.now()-at*864e5}),F=(n,z,at)=>({n,z,at:Date.now()-at*864e5-at*7e6}),hu=S.lang=='hu',L=(a,b)=>hu?a:b,MB=1e6;
  const home=[D('Desktop',[F(L('Teendők.txt','To do.txt'),1200,1),F('Spotify.lnk',1400,30),F('Discord.lnk',1400,44),D(L('Iskola','School'),[F(L('Beadandó.docx','Essay.docx'),48200,2),F(L('Órarend.xlsx','Timetable.xlsx'),15300,20)])]),
   D('Downloads',[F('Desktop-Manager-telepito-5.5.0.exe',100*MB,1),F(L('Számla.pdf','Invoice.pdf'),182000,3),{...F(L('képek.zip','pictures.zip'),24*MB,6),in:[F('IMG_3001.jpg',7.9*MB,20),F('IMG_3002.jpg',8.3*MB,20),D(L('Régi képek','Old pictures'),[F('IMG_0007.jpg',5.1*MB,900),F('IMG_0008.jpg',4.7*MB,900)])]},F(L('háttér.jpg','wallpaper.jpg'),2.4*MB,8),F(L('Képernyőkép.png','Screenshot.png'),1.1*MB,2),F(L('utazás.mp4','trip.mp4'),486*MB,12),F(L('interjú.mp3','interview.mp3'),31*MB,18),F('SteamSetup.exe',2.3*MB,90),F('7z2409-x64.msi',1.9*MB,75),F('film.mkv.crdownload',640*MB,.1)]),
   D('Documents',[D(L('Munka','Work'),[F(L('Önéletrajz.docx','CV.docx'),61000,40),F(L('Terv.pptx','Plan.pptx'),3.1*MB,12)]),F(L('Jegyzet.txt','Note.txt'),900,2),F(L('Költségek.xlsx','Budget.xlsx'),22400,5)]),
   D('Pictures',[D(L('Nyaralás','Holiday'),[F('IMG_2041.jpg',3.2*MB,150),F('IMG_2042.jpg',3.6*MB,150),F('IMG_2057.jpg',2.9*MB,149)]),F(L('naplemente.jpg','sunset.jpg'),2.1*MB,60),F(L('hegyek.jpg','mountains.jpg'),2.8*MB,61),F(L('tenger.png','sea.png'),4.4*MB,75)]),
   D('Music',[F(L('Minta dal 1.mp3','Sample song 1.mp3'),7.2*MB,90),F(L('Minta dal 2.mp3','Sample song 2.mp3'),6.4*MB,90)]),D('Videos',[F(L('születésnap.mp4','birthday.mp4'),312*MB,33)])];
  const root={n:'',dir:true,k:[D('C:',[D('Program Files',[D('Google',[]),D('Steam',[F('steam.exe',4.2*MB,14)])],100),D('Program Files (x86)',[],100),D('Users',[D('Norbi',home),D('Public',[])],300),D('Windows',[D('System32',[]),F('explorer.exe',5.3*MB,25),F('notepad.exe',360000,25)],20)]),D('D:',[D(L('Játékok','Games'),[]),D(L('Mentések','Backups'),[F('desktop-manager.json',88000,1)]),F(L('film.mkv','movie.mkv'),1.6e9,50)])]};
  const bad=c=>Object.assign(new Error(c),{code:c}),at=p=>{let d=root;for(const s of parts(p)){d=d.k?.find(x=>fold(x.n)==fold(s));if(!d)throw bad('missing')}return d},free=(d,n)=>{const m=/^(.*?)(\.[^.]+)?$/.exec(n);let x=n,i=2;while(d.k.some(f=>fold(f.n)==fold(x)))x=`${m[1]} (${i++})${m[2]||''}`;return x},copy=f=>({...f,...(f.k?{k:f.k.map(copy)}:{})}),low=p=>parts(p).length<3&&/^c:/i.test(p)||parts(p).length<2||/^c:\\(windows|program files)/i.test(p)||/^c:\\users\\norbi\\[^\\]+$/i.test(p)&&home.includes(at(p)),out=f=>({n:f.n,dir:!!f.dir,z:f.z||0,at:f.at,hid:false});
  const each=(l,f)=>{const r={n:0,bad:[]};for(const p of l)try{f(p);r.n++}catch(e){r.bad.push({c:e.code||e.message,x:base(p)})}return r},drop=p=>{if(low(p))throw bad('protected');const u=at(up(p)),f=at(p);u.k=u.k.filter(x=>x!=f);return f};
  const U='C:\\Users\\Norbi\\',hues=[[18,330],[205,160],[190,235],[265,320],[40,12]];
  const rb={n:12,z:1.4e9};
  return{places:async()=>({known:{home:U.slice(0,-1),desk:U+'Desktop',dl:U+'Downloads',docs:U+'Documents',pics:U+'Pictures',music:U+'Music',video:U+'Videos'},drives:[{p:'C:\\',l:'Windows',t:'Fixed',size:5e11,free:1.86e11},{p:'D:\\',l:L('Adatok','Data'),t:'Fixed',size:1e12,free:6.4e11}]}),
   list:async p=>at(p).k.map(out),find:async(p,q)=>{const l=[];const go=(d,b)=>d.k.forEach(f=>{const x=join(b,f.n);if(fold(f.n).includes(fold(q)))l.push({...out(f),p:x});if(f.k)go(f,x)});go(at(p),p);return{full:false,l}},
   mkdir:async(p,n)=>{const d=at(p),x=free(d,n);d.k.push({n:x,dir:true,k:[],at:Date.now()});return join(p,x)},text:async(p,n)=>{const d=at(p),x=free(d,n);d.k.push({n:x,z:0,at:Date.now()});return join(p,x)},
   rename:async(p,n)=>{if(low(p))throw bad('protected');const f=at(p);if(at(up(p)).k.some(x=>x!=f&&fold(x.n)==fold(n)))throw bad('taken');f.n=n;return join(up(p),n)},
   put:async(op,to,l)=>each(l,p=>{const d=at(to);if(under(to,p))throw bad('inside');if(op=='move'&&fold(up(p))==fold(to))return;const f=op=='move'?drop(p):copy(at(p));f.n=free(d,f.n);d.k.push(f)}),bin:async l=>{const r=each(l,drop);rb.n+=r.n;return r},binlook:async()=>({...rb}),binempty:async()=>{rb.n=rb.z=0},
   sort:async(d,f,l)=>{const u=at(d),r={made:false,ok:[],bad:[]};let to=u.k.find(x=>x.k&&fold(x.n)==fold(f));if(!to){to={n:f,dir:true,k:[],at:Date.now()};u.k.push(to);r.made=true}for(const n of l){const x=u.k.find(x=>!x.k&&x.n==n);if(!x){r.bad.push({x:n,c:'missing'});continue}u.k=u.k.filter(y=>y!=x);x.n=free(to,n);to.k.push(x);r.ok.push([n,x.n])}return r},
   unsort:async(d,f,made,l)=>{const u=at(d),r={ok:[],bad:[]},to=u.k.find(x=>x.k&&fold(x.n)==fold(f));for(const[a,b]of l){const x=to?.k.find(x=>!x.k&&x.n==b);if(!x){r.bad.push({x:a,c:'missing'});continue}to.k=to.k.filter(y=>y!=x);x.n=free(u,a);u.k.push(x);r.ok.push([a,x.n])}if(made&&to&&!to.k.length)u.k=u.k.filter(x=>x!=to);return r},
   thumb:async(p,k)=>{if(k=='icon')return'';const[a,b]=hues[[...base(p)].reduce((s,c)=>s+c.charCodeAt(0),0)%5];return'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><linearGradient id="a" x2="0" y2="1"><stop stop-color="hsl(${b} 60% 42%)"/><stop offset="1" stop-color="hsl(${a} 85% 70%)"/></linearGradient><path fill="url(#a)" d="M0 0h160v120H0z"/><circle cx="112" cy="46" r="13" fill="#fff" opacity=".85"/><path fill="hsl(${b} 45% 28%)" d="M0 92l42-38 30 26 26-18 62 40v18H0z"/><path fill="hsl(${b} 50% 17%)" d="M0 106l58-20 44 18 58-14v30H0z"/></svg>`)},
   open:async()=>{throw bad('sample')},
   zlook:async p=>{const l=[],go=(k,b)=>k.forEach(f=>{l.push({n:b+f.n+(f.k?'/':''),dir:!!f.k,z:f.z||0});if(f.k)go(f.k,b+f.n+'/')});go(at(p).in||[],'');const f=l.filter(x=>!x.dir);return{n:f.length,z:f.reduce((a,x)=>a+x.z,0),lock:false,l}},
   unzip:async(p,here)=>{const d=at(up(p)),k=(at(p).in||[]).map(copy);if(!k.length)throw bad('emptyzip');const put=f=>{f.n=free(d,f.n);d.k.push(f);return join(up(p),f.n)};return here||k.length==1&&k[0].k?k.map(put):[put({n:base(p).replace(/\.zip$/i,''),dir:true,k,at:Date.now()})]},
   zip:async(to,n,l)=>{const d=at(to),k=l.map(p=>copy(at(p))),sum=k=>k.reduce((a,f)=>a+(f.k?sum(f.k):f.z||0),0),x=free(d,n);d.k.push({n:x,z:Math.round(sum(k)*.9)+200,at:Date.now(),in:k});return join(to,x)},zstop:async()=>{}}};

 /* ---- paths ---- */
 const is=d=>typeof d=='string'&&d.startsWith('pc:'),cut=d=>d.slice(3),parts=p=>p.split('\\').filter(Boolean),base=p=>parts(p).pop()||p;
 const net=p=>p.startsWith('\\\\'),join=(d,n)=>d.endsWith('\\')?d+n:d+'\\'+n,up=p=>{const l=parts(p);if(net(p))return l.length<=2?'':'\\\\'+l.slice(0,-1).join('\\');return l.length<2?'':l.length==2?l[0]+'\\':l.slice(0,-1).join('\\')};
 const same=(a,b)=>fold(a.replace(/\\$/,''))==fold(b.replace(/\\$/,'')),under=(p,d)=>(p.replace(/\\$/,'')+'\\').toLowerCase().startsWith(d.replace(/\\$/,'').toLowerCase()+'\\');
 const clean=s=>{s=s.trim().replace(/^"(.*)"$/,'$1').replace(/\//g,'\\');s=s.replace(/^[a-z]:/,m=>m.toUpperCase());if(/^[a-z]:$/i.test(s))s+='\\';return/^([a-z]:\\|\\\\[^\\]+\\[^\\]+)[^"<>|?*]*$/i.test(s)?s.replace(/(.)\\+$/,(m,c)=>c==':'?m[0]+'\\':c):''};

 /* ---- names, signs, sizes ---- */
 const KN=[['desk','Desktop','desk'],['dl','Downloads','download'],['docs','Documents','text'],['pics','Pictures','image'],['music','Music','music'],['video','Videos','play']];
 const TY=[[/^(jpe?g|png|gif|bmp|webp|tiff?|heic|ico|svg)$/,'image','{x} picture'],[/^(mp3|wav|flac|m4a|ogg|aac|wma)$/,'music','{x} audio'],[/^(mp4|mkv|avi|mov|webm|wmv)$/,'play','{x} video'],[/^(zip|rar|7z|tar|gz|iso)$/,'layers','{x} archive'],[/^txt$/,'text','Text document'],[/^(docx?|odt|rtf)$/,'text','Word document'],[/^(xlsx?|csv|ods)$/,'grid','Excel sheet'],[/^(pptx?|odp)$/,'image','PowerPoint show'],[/^pdf$/,'book','PDF document'],[/^exe$/,'app','Program'],[/^msi$/,'app','Installer'],[/^(lnk|url)$/,'app','Shortcut'],[/^(html?|css|js|ts|json|xml|py|java|cs|cpp|c|h|php|md|ini|log|bat|cmd|ps1|ya?ml)$/,'code','{x} file']];
 const ext=n=>/\.([^.\\ ]{1,10})$/.exec(n)?.[1].toLowerCase()||'',type=f=>{if(f.dir)return{i:'folder',n:t('Folder')};const x=ext(f.n),q=TY.find(y=>y[0].test(x));return{i:q?q[1]:'app',n:x?t(q?q[2]:'{x} file',{x:x.toUpperCase()}):t('File')}};
 const size=b=>{if(b<1000)return b+' B';let i=0;while(b>=1000&&i<4){b/=1024;i++}return b.toLocaleString(locale(),{maximumFractionDigits:b<10?1:0})+' '+['B','KB','MB','GB','TB'][i]};
 const show=f=>/\.(lnk|url)$/i.test(f.n)?f.n.replace(/\.\w+$/,''):f.n;
 const when2=n=>new Date(n).toLocaleDateString(locale(),{year:'numeric',month:'2-digit',day:'2-digit'})+' '+clock(new Date(n));
 const drive=d=>`${d.l||t(d.t=='Removable'?'Removable drive':d.t=='CDRom'?'Disc drive':d.t=='Network'?'Network drive':'Local disk')} (${d.p.replace(/\\$/,'')})`;
 let places=null,B=null,demo=true,CB_=null;
 const known=p=>places&&KN.find(([k])=>places.known[k]&&same(places.known[k],p)),name=d=>{const p=cut(d);if(!p)return t('This PC');const k=known(p),v=places?.drives.find(x=>same(x.p,p));return k?t(k[1]):v?drive(v):base(p)};
 const sign=d=>{const p=cut(d);return!p||places?.drives.some(x=>same(x.p,p))?'drive':known(p)?.[2]||'folder'};

 /* ---- talking to the disk ---- */
 const back=()=>{const real_=WinApp.on;if(!B||demo==real_){demo=!real_;B=real_?real():sample();places=null;cache.clear()}return B};
 const cache=new Map(),st=w=>ts(w).pc??={dir:null,l:[],s:''};      /* cache: pictures of files */
 const ready=()=>!WinApp.on||WinApp.perm=='granted';
 const WHY={inuse:'Another program is using it. Close that program and try again.',denied:'Windows does not allow this here.',missing:'This is not there any more.',protected:'Windows needs this folder, so it stays where it is.',nobin:'This drive has no Recycle Bin. Delete it in Windows’ own File Explorer.',toobig:'This is too big for the Recycle Bin, so Windows would delete it for good. It was left alone.',inside:'A folder can’t go inside itself.',taken:'Something with this name is already here.',badname:'This name can’t be used in Windows.',slow:'Windows did not answer in time.',sample:'This is only a sample. In the Windows app your own file opens here.',perm:'Starting programs is not allowed yet.',notzip:'This is not a zip file, or it is damaged.',damaged:'This zip file is damaged. Nothing was unpacked.',unsafe:'This zip file wants to write outside its folder, so it was not unpacked.',locked:'This zip file has a password. Open it with another program, such as 7-Zip.',space:'There is not enough free space on this drive.',emptyzip:'This zip file is empty.'};
 const why=e=>{const c=e?.code||e?.c||e?.message||'';return WHY[c]?t(WHY[c]):t('Windows could not do this.')+(c&&c!='ended'?' '+String(c).slice(0,160):'')};
 async function load(w,quiet){const s=st(w),d=w.a.dir,no=s.no=(s.no||0)+1,late=()=>s.no!=no||w.a.dir!=d||!win(w.id);s.dir=d;if(!ready()){s.s='perm';return}
  if(!quiet){s.s='load';s.l=[];s.max=400}
  try{const b=back();if(!places||!cut(d))places=await b.places();const l=cut(d)?await b.list(cut(d),S.phid):[];if(late())return;const now=J_(l);if(quiet&&s.s=='ok'&&s.was==now&&cut(d))return;s.was=now;s.l=l;s.s='ok';s.e=''}
  catch(e){if(late())return;s.l=[];s.s='err';s.e=why(e)}
  calm(()=>{if(!late())drawBody(w)})}
 const wins=()=>S.wins.filter(w=>w.app=='files'&&is(w.a.dir)),reload=()=>wins().forEach(w=>{load(w,true);if(ts(w).q)deep(w)});
 window.addEventListener('focus',()=>{if(WinApp.on)wins().filter(w=>!w.min&&st(w).s!='load').forEach(w=>load(w,true))});

 /* ---- what a window shows ---- */
 const KEYS_={n:f=>0,at:f=>f.at,k:f=>type(f).n,z:f=>f.z};
 function list(w){const s=st(w),q=fold(ts(w).q||'').trim(),d=cut(w.a.dir);let l=s.l.map(f=>({...f,p:join(d,f.n)}));if(q){l=l.filter(f=>fold(f.n).includes(q));if(s.deep?.q==q){const h=new Set(l.map(f=>f.p));l.push(...s.deep.l.filter(f=>!h.has(f.p)))}}
  const[k,m]=[S.psort.replace('-',''),S.psort[0]=='-'?-1:1],g=KEYS_[k];return l.sort((a,b)=>b.dir-a.dir||m*(k=='n'?0:k=='k'?g(a).localeCompare(g(b),S.lang):g(a)-g(b))||(k=='n'?m:1)*a.n.localeCompare(b.n,S.lang,{numeric:true}))}
 function item(f,w){const s=ts(w).sel,y=type(f),x=ext(f.n),im=!f.dir&&/^(jpe?g|png|gif|bmp|tiff?)$/.test(x)?'pic':(S.own?/^(ico|url)$/:/^(exe|lnk|ico|url)$/).test(x)?'icon':'',c=im&&cache.get(f.p+f.at),k=known(f.p);
  return`<button class="tile fi pf${CB_?.cut&&CB_.l.includes(f.p)||f.hid?' dim':''}" data-pc="${esc(f.p)}" ${f.dir?`data-drop="pc:${esc(f.p)}"`:''} aria-pressed="${!!s?.has(f.p)}"><span class="th"${im&&c==null?` data-th="${im}" data-at="${f.at}"`:''}>${c?`<img class="${im}" src="${esc(c)}" alt="">`:orb(k?k[2]:y.i,'',y.i=='app'?show(f):'',/^(exe|lnk)$/.test(x)&&!f.dir?'f:'+f.p:null)}</span><span class="nm">${esc(show(f))}</span><span class="mute small mt">${when2(f.at)}</span><span class="mute small mt">${esc(y.n)}</span><span class="mute small mt r">${f.dir?'':size(f.z)}</span></button>`}
 function pane(w){const s=st(w),d=cut(w.a.dir);if(s.s=='perm')return`<div class="empty">${t('To show the files of this computer, allow starting programs.')}<div class="row" style="margin-top:12px"><button class="p" data-act="${WinApp.perm=='denied'?'wman':'wallow'}">${ic('check')}${t(WinApp.perm=='denied'?'Permissions':'Allow')}</button></div></div>`;
  if(s.s=='err')return`<div class="empty">${esc(s.e)}<div class="row" style="margin-top:12px"><button data-act="pcre">${ic('restart')}${t('Try again')}</button></div></div>`;
  if(s.s!='ok')return`<p class="empty">${t('Opening…')}</p>`;
  if(!d){const own=KN.filter(([k])=>places.known[k]);return`<h2 class="gh">${t('Folders')}</h2>${own.map(([k,n,i])=>`<button class="tile fi" data-act="pcgo" data-v="${esc(places.known[k])}" data-drop="pc:${esc(places.known[k])}">${orb(i)}<span class="nm">${t(n)}</span></button>`).join('')}<h2 class="gh">${t('Drives')}</h2><div class="drv">${places.drives.map(v=>{const u=v.size?Math.round(100-v.free/v.size*100):0;return`<button data-act="pcgo" data-v="${esc(v.p)}" data-drop="pc:${esc(v.p)}">${orb('drive')}<span class="grow"><b class="cut">${esc(drive(v))}</b>${v.size?`<i class="use${u>90?' low':''}"><i style="width:${u}%"></i></i><span class="mute small">${t('{a} free of {b}',{a:size(v.free),b:size(v.size)})}</span>`:''}</span></button>`}).join('')}</div><button class="more" data-act="szopen" data-v="use">${ic('pie')}${t('What takes up the space?')}</button>`}
  const l=list(w),max=s.max||400,busy=ts(w).q&&s.deep?.busy;return(S.fview=='list'&&l.length?`<div class="cols">${[['n','Name'],['at','Date modified'],['k','Type'],['z','Size']].map(([k,n])=>`<button data-act="pcsort" data-v="${k}" class="small" ${S.psort.replace('-','')==k?'aria-current="true"':''}>${t(n)}${S.psort==k?' ↑':S.psort=='-'+k?' ↓':''}</button>`).join('')}</div>`:'')+l.slice(0,max).map(f=>item(f,w)).join('')+(l.length>max?`<button class="more" data-act="pcmore">${t('Show more ({n})',{n:l.length-max})}</button>`:'')+(busy?`<p class="empty">${t('Searching in the subfolders…')}</p>`:!l.length?none(ts(w).q?t('Nothing matches. Try fewer letters.'):t('This folder is empty.')):'')}
 const nav=d=>{const b=(v,i,n,on)=>`<button data-act="pcgo" data-v="${esc(v)}" data-drop="pc:${esc(v)}" ${on?'aria-current="true"':''} aria-label="${esc(n)}">${ic(i)}<span class="cut">${esc(n)}</span></button>`,p=is(d)?cut(d):null,on=x=>p!=null&&same(x,p||' ');
  return(places?KN.filter(([k])=>places.known[k]).map(([k,n,i])=>b(places.known[k],i,t(n),on(places.known[k]))).join('')+'<hr>':'')+b('','home',t('This PC'),p==='')+(places?places.drives.map(v=>b(v.p,'drive',drive(v),on(v.p))).join(''):'')+'<hr>'};
 function crumbs(w){const p=cut(w.a.dir);if(ts(w).addr)return`<span class="row grow" data-enter="pcaddr"><input data-pcaddr class="grow" value="${esc(p)}" spellcheck="false" aria-label="${t('Address')}" placeholder="C:\\"></span>`;
  const l=[];let x=p;while(x){l.unshift(x);x=up(x)}const h=places?.known.home,i=h?l.findIndex(q=>same(q,h)):-1;
  return`<div class="crumbs" data-act="pcedit" aria-description="${t('Click to type an address')}">${['',...(i>=0&&i<l.length-1?l.slice(i+1):l)].map(q=>`<button data-act="pcgo" data-v="${esc(q)}" data-drop="pc:${esc(q)}" class="cut">${esc(name('pc:'+q))}</button>`).join(ic('right'))}</div>`}
 const selbar=w=>{const s=[...(ts(w).sel||[])],b=(a,i,l)=>`<button data-act="pcdo" data-v="${a}">${ic(i)}<span>${t(l)}</span></button>`,x=st(w);if(!cut(w.a.dir)||x.s!='ok')return'<span class="grow"></span>';if(!s.length){const n=list(w).length;return`<span class="mute small grow">${n==1?t('1 item'):t('{n} items',{n})}${ts(w).q&&x.deep?.full?' · '+t('Only the first results are shown.'):''}</span>`}
  const z=list(w).filter(f=>s.includes(f.p)&&!f.dir).reduce((a,f)=>a+f.z,0);return`<span class="mute small grow">${t('{n} selected',{n:s.length})}${z?', '+size(z):''}</span>`+(zipsOf(w,s)?b('unzip','box','Unpack'):'')+(s.length==1?(zipsOf(w,s)?'':b('open','app','Open'))+b('ren','edit','Rename'):'')+b('cut','cut','Cut')+b('copy','copy','Copy')+b('del','trash','Delete')};
 function view(w){const s=ts(w),d=w.a.dir,p=cut(d),x=st(w);s.h??=[];s.f??=[];s.sel??=new Set();if(x.dir!=d||x.s=='perm'&&ready()||x.s=='ok'&&!places||!!x.demo!=!WinApp.on){x.demo=!WinApp.on;x.deep=null;load(w)}
  const c=(a,i,n,q='')=>`<button data-act="${a}" ${q}>${ic(i)}<span>${t(n)}</span></button>`;
  return`<div class="fm">${sideNav(d)}<div class="fmain">${WinApp.on?'':`<p class="demo small">${ic('info')}<span>${t('Sample files. A browser can’t see your computer; the Windows app shows your own files here.')}</span></p>`}<div class="fbar">${btn('fback','left',t('Back'),s.h.length?'':'disabled')}${btn('ffwd','right',t('Forward'),s.f.length?'':'disabled')}${btn('pcup','up',t('Up one level'),p?'':'disabled')}${btn('pcre','restart',t('Refresh'))}${crumbs(w)}${p?`<input data-fq type="search" value="${esc(s.q||'')}" placeholder="${t('Search here')}" aria-label="${t('Search here')}">${btn('fview',S.fview=='grid'?'list':'grid',S.fview=='grid'?t('Show details'):t('Show as icons'))}`:''}</div>${p?`<div class="fbar">${c('pcnew','folder','New folder','data-v="dir"')}${c('pcnew','text','New text file','data-v="txt"')}${CB_?c('pcpaste','copy','Paste'):''}${known(p)?.[0]=='dl'?c('szopen','box','Tidy up','data-v="dl"'):''}</div>`:''}
  <div class="pane pcp ${p?S.fview:'grid home'}" data-pane data-drop="${esc(d)}" data-scroll>${pane(w)}</div><div class="selbar">${selbar(w)}</div></div></div>`}
 const mark=w=>{const e=els.get(w.id),s=ts(w).sel||new Set();if(!e)return;e.querySelectorAll('[data-pc]').forEach(b=>b.setAttribute('aria-pressed',s.has(b.dataset.pc)));const b=e.querySelector('.selbar');if(b)b.innerHTML=selbar(w)};
 /* only the list: the search field keeps the cursor */
 const redo_=w=>{const e=els.get(w.id)?.querySelector('.pane');if(e&&is(w.a.dir)){e.innerHTML=pane(w);mark(w);after(w)}};
 let tm=0;function filter(w){const s=st(w);s.deep=null;redo_(w);clearTimeout(tm);if(fold(ts(w).q||'').trim().length>1)tm=setTimeout(()=>deep(w),450)}
 async function deep(w){const s=st(w),q=fold(ts(w).q||'').trim(),d=w.a.dir;if(!q||!cut(d)||!ready())return;const me=s.deep={q,l:s.deep?.q==q?s.deep.l:[],busy:true};redo_(w);let r={l:[]};try{r=await back().find(cut(d),(ts(w).q||'').trim())}catch(e){}if(s.deep!=me||w.a.dir!=d||!win(w.id))return;Object.assign(me,r,{busy:false});calm(()=>redo_(w))}

 /* small pictures, only for what is on screen */
 let eye=null,queue=[],busy=false;
 function after(w){const e=els.get(w.id)?.querySelector('.pcp');if(!e)return;eye||=new IntersectionObserver(l=>{for(const x of l)if(x.isIntersecting){eye.unobserve(x.target);queue.push(x.target)}pump()});e.querySelectorAll('[data-th]').forEach(x=>eye.observe(x));if(ts(w).addr){const i=e.parentNode.querySelector('[data-pcaddr]');if(i&&document.activeElement!=i){i.focus();i.select()}}}
 async function pump(){if(busy)return;busy=true;while(queue.length){const x=queue.shift(),b=x.closest('[data-pc]');if(!x.isConnected||!b)continue;const p=b.dataset.pc,k=p+x.dataset.at,how=x.dataset.th;let u=cache.get(k);
   if(u==null){try{u=await back().thumb(p,how)}catch(e){u='';if(e.code=='ended'||e.code=='perm'){queue=[];break}}if(cache.size>600)cache.delete(cache.keys().next().value);cache.set(k,u)}
   if(u)document.querySelectorAll(`[data-pc="${CSS.escape(p)}"] .th`).forEach(h=>{h.removeAttribute('data-th');h.innerHTML=`<img class="${how}" src="${esc(u)}" alt="">`})}busy=false}

 /* ---- going, opening, changing ---- */
 const go=(w,p)=>{ts(w).addr=false;st(w).deep=null;goDir(w,'pc:'+p)},where=w=>cut(w.a.dir);
 async function open(p,w){let f=null;for(const x of w?[w]:[]){f=list(x).find(f=>f.p==p)}
  if(f?.dir)return go(w,p);
  if(!w){if(!ready())return openWin('files',{dir:'pc:'});try{await back().list(p,false);return openWin('files',{dir:'pc:'+p})}catch(e){if(e.code=='denied'||e.code=='missing'&&!ext(p))return say(base(p)+': '+why(e))}}
  if(isZip(p))return zipBox(p);
  try{await back().open(p)}catch(e){say(e.code=='sample'?why(e):base(p)+': '+why(e))}}
 async function act(f,msg){try{const r=await f();reload();if(msg)say(msg(r));return r}catch(e){say(why(e));reload()}}
 function make(w,k){const p=where(w);if(!p)return;const dir=k=='dir';ask({title:t(dir?'New folder':'New text file'),ok:t('Create'),fields:[{k:'n',label:t('Name'),v:dir?t('New folder'):t('New text')+'.txt'}],save:v=>{let n=v.n.trim();if(!n)return t('Give it a name.');if(!okName(n))return t(WHY.badname);if(!dir&&!ext(n))n+='.txt';form.after=()=>act(async()=>{const x=await back()[dir?'mkdir':'text'](p,n);ts(w).sel=new Set([x])})}})}
 const okName=n=>!/[\\/:*?"<>|\x00-\x1f]/.test(n)&&!/[. ]$/.test(n)&&!/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)&&n.length<200;
 function ren(p){const n=base(p),i=n.lastIndexOf('.');ask({title:t('Rename'),ok:t('Rename'),fields:[{k:'n',label:t('Name'),v:n}],save:v=>{const x=v.n.trim();if(!x)return t('Give it a name.');if(!okName(x))return t(WHY.badname);if(x==n)return;const go_=()=>act(()=>back().rename(p,x));
   form.after=ext(n)!=ext(x)&&!/\\$/.test(p)&&i>0?()=>ask({title:t('Change the ending too?'),note:t('Without the ending “.{x}” Windows may not know what to open the file with.',{x:ext(n)}),ok:t('Rename'),safe:1,save:()=>{form.after=go_}}):go_}});if(i>0)setTimeout(()=>$('dlg').querySelector('input')?.setSelectionRange(0,i))}
 const result=(r,one,many)=>r.bad.length?r.bad[0].x+': '+why(r.bad[0])+(r.bad.length>1?' '+t('{n} more could not be done.',{n:r.bad.length-1}):''):r.n==1?t(one):t(many,{n:r.n});
 let moving=0;
 async function put(op,to,l){moving++;const off=l.length&&toast(t(op=='move'?'Moving…':'Copying…'),{kind:'pcjob',stay:true});try{return await act(()=>back().put(op,to,l),r=>result(r,op=='move'?'Moved':'Copied',op=='move'?'{n} items moved':'{n} items copied'))}finally{moving--;off&&off()}}
 function del(l){if(!l.length)return;ask({title:t('Move to the Windows Recycle Bin?'),note:(l.length>1?t('{n} items.',{n:l.length}):base(l[0]))+' '+t('You can restore it from there.'),ok:t('Delete'),save:()=>{form.after=()=>{clearSel();act(()=>back().bin(l),r=>result(r,'Moved to the Recycle Bin','{n} items moved to the Recycle Bin'))}}})}
 const clip_=(cutIt,l)=>{CB_={cut:cutIt,l:[...l]};say(t(cutIt?'Cut. Paste it in another folder.':'Copied. Paste it in another folder.'));wins().forEach(drawBody)},paste_=async w=>{const c=CB_,to=where(w);if(!c||!to)return;if(c.cut)CB_=null;await put(c.cut?'move':'copy',to,c.l);wins().forEach(drawBody)};
 function props(p,w){const f=w&&list(w).find(f=>f.p==p);if(!f)return;const r=(a,b)=>`<dt>${t(a)}</dt><dd>${esc(b)}</dd>`;ask({title:show(f),cancel:t('Close'),fields:[{type:'raw',html:`<dl>${r('Type',type(f).n)}${r('Location',up(p))}${f.dir?'':r('Size',size(f.z))}${r('Date modified',when2(f.at))}</dl>`}],more:[{n:t('Copy path'),f:()=>copy(p)}]})}

 /* ---- zip files ---- */
 const isZip=p=>ext(p)=='zip',zipsOf=(w,l)=>l.length>0&&l.every(isZip)&&!list(w).some(f=>f.dir&&l.includes(f.p));let zipping=false,halt=false;
 function progress(n,all){const e=document.querySelector('.toast[data-kind=zipjob] .grow>span');if(e&&all)e.textContent=Math.min(100,Math.floor(n/all*100))+'%  ('+size(n)+' / '+size(all)+')'}
 async function zipJob(title,f,done){if(zipping)return say(t('Another zip file is being worked on. Wait until it is ready.'));zipping=true;halt=false;const off=toast('…',{title,kind:'zipjob',stay:true,acts:[{n:t('Cancel'),f(){halt=true;back().zstop()}}]});let r=null;
  try{r=await f()}catch(e){if(!halt)say(why(e))}finally{zipping=false;off()}if(halt&&!r)setTimeout(()=>{reload();say(t('Stopped. Nothing was left behind.'))},1500);else{reload();if(r)done(r)}}
 const pick=l=>{for(const w of wins())if(l.some(p=>same(up(p),where(w)))){ts(w).sel=new Set(l);mark(w)}};
 const unzip=(p,here)=>zipJob(t('Unpacking: {n}',{n:base(p)}),()=>back().unzip(p,here),l=>{setTimeout(()=>pick(l),400);toast(l.length==1?base(l[0]):t('{n} items',{n:l.length}),{title:t('Unpacked'),kind:'zipok',ms:8000,acts:[{n:t('Open'),p:1,f:()=>l.length==1&&!here?openWin('files',{dir:'pc:'+l[0]}):openWin('files',{dir:'pc:'+up(l[0])})}]})});
 async function unzipAll(l){for(const p of l){await unzip(p,false);if(halt)break}}
 function zipUp(l,w){const to=where(w)||up(l[0]),n=(l.length==1?base(l[0]).replace(/(.)\.[^.]+$/,'$1'):base(to).replace(/[:\\]/g,'')||'zip')+'.zip';ask({title:t('Pack into a zip file'),note:l.length==1?base(l[0]):t('{n} items.',{n:l.length}),ok:t('Pack'),fields:[{k:'n',label:t('Name'),v:n}],save:v=>{let x=v.n.trim();if(!x)return t('Give it a name.');if(!/\.zip$/i.test(x))x+='.zip';if(!okName(x))return t(WHY.badname);form.after=()=>zipJob(t('Packing: {n}',{n:x}),()=>back().zip(to,x,l),p=>{setTimeout(()=>pick([p]),400);say(t('Ready: {n}',{n:base(p)}))})}})}
 async function zipBox(p){let z;try{z=await back().zlook(p)}catch(e){return say(base(p)+': '+why(e))}
  const row=f=>`<li>${ic(f.dir?'folder':type(f).i)}<span class="grow cut">${esc(f.n.replace(/\/$/,'').replace(/\//g,' › '))}</span><span class="mute small">${f.dir?'':size(f.z)}</span></li>`;
  ask({title:base(p),wide:1,note:t('{n} files, {z} after unpacking.',{n:z.n,z:size(z.z)})+(z.lock?' '+t(WHY.locked):''),fields:[{type:'raw',html:`<ul class="zl" data-scroll>${z.l.map(row).join('')}${z.l.length>=400?`<li class="mute small">…</li>`:''}</ul>`}],cancel:t('Close'),
   ...(z.lock||!z.l.length?{}:{ok:t('Unpack into a folder'),more:[{n:t('Unpack here'),f:()=>unzip(p,true)}],save:()=>{form.after=()=>unzip(p,false);return null}})})}
 const sortBy=k=>{S.psort=S.psort==k?'-'+k:k;save();refresh()};

 /* ---- clicks, menus, keys, dropping: called from js/main.js ---- */
 function click(b,e,touch){const w=winOf(b),s=ts(w),p=b.dataset.pc;if(e.detail==0||touch||e.detail==2&&!e.ctrlKey&&!e.metaKey)return open(p,w);
  if(e.ctrlKey||e.metaKey)s.sel.has(p)?s.sel.delete(p):s.sel.add(p);else if(e.shiftKey&&s.last){const l=list(w).map(f=>f.p),[a,z]=[l.indexOf(s.last),l.indexOf(p)].sort((x,y)=>x-y);s.sel=new Set(l.slice(Math.max(a,0),z+1))}else s.sel=new Set([p]);if(!e.shiftKey)s.last=p;mark(w)}
 function itemMenu(b){const w=winOf(b),s=ts(w),p=b.dataset.pc;if(!s.sel.has(p)){s.sel=new Set([p]);mark(w)}const l=[...s.sel],one=l.length==1,f=list(w).find(f=>f.p==p);
  return[{n:t('Open'),i:'app',dis:!one,f:()=>open(p,w)},f?.dir&&one?{n:t('Open in a new window'),i:'plus',f:()=>newWin(p)}:null,...(zipsOf(w,l)?[{n:t('Unpack into a folder'),i:'box',f:()=>unzipAll(l)},{n:t('Unpack here'),i:'box',dis:!one,f:()=>unzip(p,true)}]:[]),{n:t('Pack into a zip file'),i:'layers',f:()=>zipUp(l,w)},'-',{n:t('Cut'),i:'cut',f:()=>clip_(true,l)},{n:t('Copy'),i:'copy',f:()=>clip_(false,l)},'-',{n:t('Rename'),i:'edit',dis:!one,f:()=>ren(p)},{n:t('Delete'),i:'trash',f:()=>del(l)},'-',{n:t(onDesk('pc:'+p)?'Remove from desktop':'Add to desktop'),i:'desk',dis:!one,f:()=>toggleDesk('pc:'+p)},{n:t('Copy path'),i:'copy',dis:!one,f:()=>copy(p)},{n:t('Properties'),i:'info',dis:!one,f:()=>props(p,w)}]}
 function newWin(p){openWin('files',{dir:'pc:'+p})}
 const bgMenu=w=>[...(where(w)?[{n:t('New folder'),i:'folder',f:()=>make(w,'dir')},{n:t('New text file'),i:'text',f:()=>make(w,'txt')},{n:t('Paste'),i:'copy',dis:!CB_,f:()=>paste_(w)},{n:t('Select all'),i:'check',f:()=>all(w)},'-',...[['n','Sort by name'],['at','Sort by date'],['k','Sort by type'],['z','Sort by size']].map(([k,n])=>({n:t(n),on:S.psort.replace('-','')==k,f:()=>sortBy(k)})),'-',{n:t('Show hidden files'),on:S.phid,f:()=>{S.phid=!S.phid;save();wins().forEach(w=>load(w))}}]:[]),{n:t('Refresh'),i:'restart',f:()=>load(w)}];
 const all=w=>{ts(w).sel=new Set(list(w).map(f=>f.p));mark(w)};
 function key(e,w){const s=[...(ts(w).sel||[])],g=e.target,fo=g.closest?.('[data-pc]')?.dataset.pc,l=s.length?s:fo?[fo]:[],ctrl=e.ctrlKey||e.metaKey,x=e.key.toLowerCase(),no=()=>e.preventDefault();
  if(e.key=='F5'){no();return load(w)}if(ctrl&&x=='l'||e.key=='F4'&&!e.altKey){no();ts(w).addr=true;return drawBody(w)}
  if(e.altKey&&e.key=='ArrowUp'||e.key=='Backspace'){no();return where(w)&&go(w,up(where(w)))}if(e.altKey&&/^Arrow(Left|Right)$/.test(e.key)){no();const b=els.get(w.id).querySelector(`[data-act=${e.key=='ArrowLeft'?'fback':'ffwd'}]`);return b&&!b.disabled&&b.click()}
  if(!where(w))return;if(ctrl&&x=='a'){no();all(w)}else if(ctrl&&x=='v'){no();paste_(w)}else if(ctrl&&e.shiftKey&&x=='n'){no();make(w,'dir')}
  else if(v2(e.key)&&fo){no();const a=[...els.get(w.id).querySelectorAll('[data-pc]')],i=a.findIndex(b=>b.dataset.pc==fo),f=/^Arrow(Up|Down)$/.test(e.key)&&S.fview=='grid',cols=f?a.filter(b=>b.offsetTop==a[0].offsetTop).length:1,n=a[clamp(i+v2(e.key)*cols,0,a.length-1)];n.focus();ts(w).sel=new Set([n.dataset.pc]);ts(w).last=n.dataset.pc;mark(w)}
  else if(l.length){if(e.key=='Delete')del(l);else if(e.key=='F2'){no();ren(l[0])}else if(ctrl&&(x=='c'||x=='x')){no();clip_(x=='x',l)}}
  /* a letter jumps to the next name that starts with it, as in Windows */
  if(!ctrl&&!e.altKey&&/^[\p{L}\p{N}]$/u.test(e.key)){const f=list(w),i=f.findIndex(y=>y.p==(fo||s[0])),n=[...f.slice(i+1),...f.slice(0,i+1)].find(y=>fold(y.n).startsWith(fold(e.key)));if(n){ts(w).sel=new Set([n.p]);mark(w);els.get(w.id).querySelector(`[data-pc="${CSS.escape(n.p)}"]`)?.focus()}}}
 /* dropped on a folder: the same drive moves, another drive copies; Ctrl always copies */
 function drop(to,l,ctrl){to=cut(to);if(!to||l.some(p=>same(p,to)||same(up(p),to)))return;clearSel();put(ctrl||fold(to[0])!=fold(l[0][0])||net(to)?'copy':'move',to,l)}
 const acts={pcgo:e=>{const w=winOf(e);if(w.a.dir!='pc:'+e.dataset.v)go(w,e.dataset.v)},pcup:e=>{const w=winOf(e);go(w,up(where(w)))},pcre:e=>load(winOf(e)),pcnew:e=>make(winOf(e),e.dataset.v),pcpaste:e=>paste_(winOf(e)),pcsort:e=>sortBy(e.dataset.v),pcmore(e){const w=winOf(e);st(w).max=(st(w).max||400)+800;redo_(w)},pcedit(e){const w=winOf(e);ts(w).addr=true;drawBody(w)},
  pcaddr(){const w=win(active),i=els.get(active)?.querySelector('[data-pcaddr]');if(!i)return;const v=i.value.trim(),p=clean(v);if(v&&!p)return say(t('Type a full address, such as C:\\Users.'));go(w,p)},
  pcdo(e){const w=winOf(e),s=[...ts(w).sel];if(!s.length)return drawBody(w);({open:()=>open(s[0],w),ren:()=>ren(s[0]),cut:()=>clip_(true,s),copy:()=>clip_(false,s),del:()=>del(s),unzip:()=>unzipAll(s)})[e.dataset.v]()},
  ffwd(e){const w=winOf(e),s=ts(w),d=s.f.pop();if(d){s.h.push(w.a.dir);goDir(w,d,true)}}};
 /* what js/space.js needs from here */
 const kit={LIB,back,ready,size,type,why,drive,when2,base,up,join,same,okName,goto:p=>openWin('files',{dir:'pc:'+p}),reload:()=>reload(),places:async()=>places=await back().places(),async work(f){moving++;try{return await f()}finally{moving--}}};
 return{kit,get busy(){return zipping||moving>0},is,view,nav,name,sign,after,mark,filter,click,itemMenu,bgMenu,key,drop,acts,open:p=>open(p),script:()=>PSH_BASE+LIB+FS+PSH_LOOP,blur(w){if(ts(w).addr){ts(w).addr=false;drawBody(w)}}}
})();
/* the left side of the Files window: this computer first, then what is kept inside this desktop */
const sideNav=d=>{const nav=(v,i,n)=>`<button data-act="fgo" data-v="${v}" ${v[0]=='@'?'':`data-drop="${v}"`} ${v==d||v=='root'&&!PC.is(d)&&d!='trash'&&d!='@loc'?'aria-current="true"':''} aria-label="${esc(n)}">${ic(i)}<span class="cut">${esc(n)}</span></button>`;
 return`<div class="fnav">${PC.nav(d)}${nav('root','folder',t('My files'))}${nav('trash','trash',t('Trash'))}${nav('@loc','pin',t('Saved locations'))}${WinApp.on?`<button data-act="open" data-v="sys:bin" aria-label="${t('Windows Recycle Bin')}">${ic('trash')}<span class="cut">${t('Windows Recycle Bin')}</span></button>`:''}</div>`};
