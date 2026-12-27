#!/usr/bin/perl
# Diwali Party 離線版（Mac）：只給這台電腦用的小型網頁伺服器（http://localhost:28128/）。
# 由 START-Mac.command 啟動；關掉視窗（或按 Control-C）就結束。不連網路、不安裝任何東西、不改電腦設定。
# 只用 macOS 內建的 Perl 與核心模組；和 server.ps1（Windows）做同樣的事。每一個連線分出一個小行程處理，
# 影片可以分段要（Range），Safari 才播得出來。
use strict;
use warnings;
use IO::Socket::INET;
use IO::Select;
use Cwd qw(realpath);
use File::Basename qw(dirname);

my $port = 28128;
my $nobrowser = 0;
for my $a (@ARGV) {
  $nobrowser = 1 if $a eq '-NoBrowser';
  $port = $1 if $a =~ /^-Port=(\d+)$/;
}
my $here = dirname(realpath($0));
my $root = realpath("$here/../site");
my $start = "http://localhost:$port/diwali-party/index.html";
$| = 1;

sub open_page {
  return if $nobrowser;
  my $u = shift;
  system("open -a 'Google Chrome' '$u' 2>/dev/null") == 0 or system('open', $u);
}

if (!defined $root || !-d "$root/diwali-party") {
  print "\n  找不到 site 資料夾。請先把整個壓縮檔解壓縮，再點兩下 START-Mac.command。\n\n";
  exit 1;
}

my @listen;
my $v4 = IO::Socket::INET->new(LocalAddr => '127.0.0.1', LocalPort => $port, Listen => 64, ReuseAddr => 1, Proto => 'tcp');
push @listen, $v4 if $v4;
# 有些瀏覽器會先用 IPv6 的 localhost（::1）；有 IO::Socket::IP 就一起聽，沒有也沒關係
if ($v4 && eval { require IO::Socket::IP; 1 }) {
  my $v6 = eval { IO::Socket::IP->new(LocalHost => '::1', LocalPort => $port, Listen => 64, ReuseAddr => 1, V6Only => 1, Proto => 'tcp') };
  push @listen, $v6 if $v6;
}
if (!@listen) {
  print "\n  離線版好像已經開著了（或 $port 被別的程式用掉）。直接幫你打開瀏覽器。\n\n";
  open_page($start);
  sleep 5;
  exit 0;
}

my %mime = (
  html => 'text/html; charset=utf-8', htm => 'text/html; charset=utf-8', js => 'text/javascript; charset=utf-8', mjs => 'text/javascript; charset=utf-8',
  css => 'text/css; charset=utf-8', json => 'application/json; charset=utf-8', webmanifest => 'application/manifest+json; charset=utf-8', txt => 'text/plain; charset=utf-8',
  svg => 'image/svg+xml', png => 'image/png', jpg => 'image/jpeg', jpeg => 'image/jpeg', webp => 'image/webp', gif => 'image/gif', ico => 'image/x-icon',
  mp3 => 'audio/mpeg', wav => 'audio/wav', mp4 => 'video/mp4', webm => 'video/webm', wasm => 'application/wasm', woff2 => 'font/woff2', pdf => 'application/pdf',
  docx => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
);
my %text = (200 => 'OK', 206 => 'Partial Content', 302 => 'Found', 400 => 'Bad Request', 404 => 'Not Found', 405 => 'Method Not Allowed', 416 => 'Range Not Satisfiable');

sub head {
  my ($c, $code, %h) = @_;
  my $o = "HTTP/1.1 $code $text{$code}\r\n";
  $h{'Connection'} = 'close';
  $h{'Cache-Control'} = 'no-cache';
  $o .= "$_: $h{$_}\r\n" for sort keys %h;
  print $c $o . "\r\n";
}
sub plain {
  my ($c, $code, $method) = @_;
  my $b = "$code";
  head($c, $code, 'Content-Type' => 'text/plain; charset=utf-8', 'Content-Length' => length $b);
  print $c $b if $method ne 'HEAD';
}

sub handle {
  my $c = shift;
  binmode $c;
  $c->autoflush(1);
  local $SIG{ALRM} = sub { exit 0 };
  alarm 20;
  my $first = <$c>;
  return unless defined $first;
  my ($method, $uri) = $first =~ m{^([A-Z]+) (\S+) HTTP/1\.[01]\r?\n?$};
  my %h;
  while (defined(my $l = <$c>)) {
    $l =~ s/\r?\n$//;
    last if $l eq '';
    $h{lc $1} = $2 if $l =~ /^([^:]+):\s*(.*)$/;
  }
  alarm 0;
  return plain($c, 400, 'GET') unless defined $method && defined $uri && $uri =~ m{^/};
  return plain($c, 405, 'GET') unless $method eq 'GET' || $method eq 'HEAD';
  my $raw = $uri;
  $raw =~ s/[?#].*$//;
  my $path = $raw;
  $path =~ s/%([0-9A-Fa-f]{2})/chr(hex($1))/ge;
  $path .= 'index.html' if $path =~ m{/$};
  # 不能讀到 site 資料夾外面
  return plain($c, 404, $method) if $path =~ /\0/ || $path =~ m{\\} || grep { $_ eq '..' } split m{/}, $path;
  my $full = $root . $path;
  if (-d $full) {
    head($c, 302, 'Location' => "$raw/", 'Content-Length' => 0);
    return;
  }
  my $real = -f $full ? realpath($full) : undef;
  return plain($c, 404, $method) unless defined $real && index($real, "$root/") == 0;
  my $len = -s $real;
  my ($ext) = $real =~ /\.([A-Za-z0-9]+)$/;
  my $ct = $mime{lc($ext || '')} || 'application/octet-stream';
  my ($s, $e, $partial) = (0, $len - 1, 0);
  if (defined $h{range} && $h{range} =~ /^bytes=(\d*)-(\d*)$/) {
    my ($a, $b) = ($1, $2);
    if ($a ne '') { $s = $a + 0; $e = $b + 0 if $b ne '' && $b + 0 < $len - 1; }
    elsif ($b ne '') { $s = $len - $b; $s = 0 if $s < 0; }
    if ($a ne '' || $b ne '') {
      if ($s > $e || $s >= $len) {
        head($c, 416, 'Content-Range' => "bytes */$len", 'Content-Length' => 0, 'Accept-Ranges' => 'bytes');
        return;
      }
      $partial = 1;
    }
  }
  my $left = $e - $s + 1;
  $left = 0 if $left < 0;
  my %hh = ('Content-Type' => $ct, 'Content-Length' => $left, 'Accept-Ranges' => 'bytes');
  $hh{'Content-Range'} = "bytes $s-$e/$len" if $partial;
  head($c, $partial ? 206 : 200, %hh);
  return if $method eq 'HEAD' || $left <= 0;
  open(my $fh, '<', $real) or return;
  binmode $fh;
  seek($fh, $s, 0);
  my $buf;
  while ($left > 0) {
    my $n = read($fh, $buf, $left < 65536 ? $left : 65536);
    last unless $n;
    print $c $buf or last;
    $left -= $n;
  }
  close $fh;
}

$SIG{CHLD} = 'IGNORE';
$SIG{PIPE} = 'IGNORE';
print "\n  土城國小 五甲英語　排燈節派對　離線版\n";
print "  已經開始：$start\n";
print "  上課中請不要關這個視窗；關掉視窗（或按 Control-C）就是結束。\n\n";
open_page($start);

my $sel = IO::Select->new(@listen);
while (1) {
  for my $l ($sel->can_read) {
    my $c = $l->accept or next;
    my $pid = fork();
    if (defined $pid && $pid == 0) {
      $_->close for @listen;
      eval { handle($c) };
      close $c;
      exit 0;
    }
    close $c;
  }
}
