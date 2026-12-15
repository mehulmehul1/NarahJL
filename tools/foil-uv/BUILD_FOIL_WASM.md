# Building `foil_wasm.wasm` Locally (Optional Native WASM Accelerator)

`tools/foil-uv/unwrap.ts` works out-of-the-box in Node/TypeScript with our deterministic 0.00%-overlap chart-projection UV2 packer. To swap in the upstream MIT-licensed `codepawl/foil` 331 KB Rust/WASM conformal unwrapper locally:

```bash
git clone https://github.com/codepawl/foil.git /tmp/foil && cd /tmp/foil
rustup target add wasm32-unknown-unknown && cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/foil*.wasm /path/to/NarahJL/tools/foil-uv/foil_wasm.wasm
```

Once `tools/foil-uv/foil_wasm.wasm` is present, `tools/foil-uv/unwrap.ts` automatically loads and executes `unwrapAndPack` via WebAssembly.
