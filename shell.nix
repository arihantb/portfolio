{ pkgs ? import <nixpkgs> { } }:

pkgs.mkShell {
  packages = [ pkgs.nodejs_26 ];

  shellHook = ''
    echo "Node $(node -v) · npm $(npm -v)"
  '';
}
