{
  description = "Remember the digits of τ as paths on a numeric keypad";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" "x86_64-darwin" "aarch64-darwin" ];
      forEachSystem = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
      tools = pkgs: [ pkgs.nodejs_24 pkgs.esbuild pkgs.typescript ];
    in
    {
      devShells = forEachSystem (pkgs: {
        default = pkgs.mkShell { packages = tools pkgs; };
      });

      packages = forEachSystem (pkgs: {
        default = pkgs.stdenvNoCC.mkDerivation {
          name = "numpad";
          src = self;
          nativeBuildInputs = tools pkgs;
          doCheck = true;
          buildPhase = "npm run build";
          checkPhase = "npm run check";
          installPhase = ''
            mkdir -p $out
            cp index.html sw.js manifest.webmanifest icon.svg icon.png $out
          '';
        };
      });
    };
}
