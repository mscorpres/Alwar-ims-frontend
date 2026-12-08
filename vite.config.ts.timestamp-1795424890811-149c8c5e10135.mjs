// vite.config.ts
import { defineConfig } from "file:///D:/alwar%20frontend/Alwar-ims-frontend/node_modules/vite/dist/node/index.js";
import react from "file:///D:/alwar%20frontend/Alwar-ims-frontend/node_modules/@vitejs/plugin-react-swc/index.js";
import path from "path";
import tsconfigPaths from "file:///D:/alwar%20frontend/Alwar-ims-frontend/node_modules/vite-tsconfig-paths/dist/index.mjs";
import tailwindcss from "file:///D:/alwar%20frontend/Alwar-ims-frontend/node_modules/@tailwindcss/vite/dist/index.mjs";
var __vite_injected_original_dirname = "D:\\alwar frontend\\Alwar-ims-frontend";
var vite_config_default = defineConfig({
  plugins: [react(), tsconfigPaths(), tailwindcss()],
  resolve: {
    alias: [
      {
        find: "@",
        replacement: path.resolve(__vite_injected_original_dirname, "src")
      }
    ]
  },
  optimizeDeps: {
    include: [
      "@mui/material",
      "@mui/material/styles",
      "@mui/system",
      "@mui/styled-engine",
      "@mui/icons-material",
      "@mui/x-data-grid",
      "@emotion/react",
      "@emotion/styled",
      "@emotion/cache",
      // add — internal dep, often the one triggering re-discovery
      "@emotion/serialize"
      // add — same reason
    ]
  },
  server: {
    port: 3e3,
    host: true,
    warmup: {
      clientFiles: ["./src/App.jsx", "./src/main.jsx"]
    }
  },
  build: {
    sourcemap: true,
    // required for Sentry source maps
    rollupOptions: {
      output: {
        manualChunks: {
          antd: ["antd"],
          "mui-vendor": [
            "@mui/material",
            "@mui/material/styles",
            "@emotion/react",
            "@emotion/styled"
          ],
          "react-vendor": ["react", "react-dom", "react-router-dom"]
        }
      }
    }
  }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCJEOlxcXFxhbHdhciBmcm9udGVuZFxcXFxBbHdhci1pbXMtZnJvbnRlbmRcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIkQ6XFxcXGFsd2FyIGZyb250ZW5kXFxcXEFsd2FyLWltcy1mcm9udGVuZFxcXFx2aXRlLmNvbmZpZy50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vRDovYWx3YXIlMjBmcm9udGVuZC9BbHdhci1pbXMtZnJvbnRlbmQvdml0ZS5jb25maWcudHNcIjtpbXBvcnQgeyBkZWZpbmVDb25maWcgfSBmcm9tIFwidml0ZVwiO1xyXG5pbXBvcnQgcmVhY3QgZnJvbSBcIkB2aXRlanMvcGx1Z2luLXJlYWN0LXN3Y1wiO1xyXG5pbXBvcnQgcGF0aCBmcm9tIFwicGF0aFwiO1xyXG5pbXBvcnQgdHNjb25maWdQYXRocyBmcm9tIFwidml0ZS10c2NvbmZpZy1wYXRoc1wiO1xyXG5pbXBvcnQgdGFpbHdpbmRjc3MgZnJvbSBcIkB0YWlsd2luZGNzcy92aXRlXCI7XHJcblxyXG4vLyBodHRwczovL3ZpdGVqcy5kZXYvY29uZmlnL1xyXG5leHBvcnQgZGVmYXVsdCBkZWZpbmVDb25maWcoe1xyXG4gIHBsdWdpbnM6IFtyZWFjdCgpLCB0c2NvbmZpZ1BhdGhzKCksIHRhaWx3aW5kY3NzKCldLFxyXG4gIHJlc29sdmU6IHtcclxuICAgIGFsaWFzOiBbXHJcbiAgICAgIHtcclxuICAgICAgICBmaW5kOiBcIkBcIixcclxuICAgICAgICByZXBsYWNlbWVudDogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgXCJzcmNcIiksXHJcbiAgICAgIH0sXHJcbiAgICBdLFxyXG4gIH0sXHJcbiAgb3B0aW1pemVEZXBzOiB7XHJcbiAgICBpbmNsdWRlOiBbXHJcbiAgICAgIFwiQG11aS9tYXRlcmlhbFwiLFxyXG4gICAgICBcIkBtdWkvbWF0ZXJpYWwvc3R5bGVzXCIsXHJcbiAgICAgIFwiQG11aS9zeXN0ZW1cIixcclxuICAgICAgXCJAbXVpL3N0eWxlZC1lbmdpbmVcIixcclxuICAgICAgXCJAbXVpL2ljb25zLW1hdGVyaWFsXCIsXHJcbiAgICAgIFwiQG11aS94LWRhdGEtZ3JpZFwiLFxyXG4gICAgICBcIkBlbW90aW9uL3JlYWN0XCIsXHJcbiAgICAgIFwiQGVtb3Rpb24vc3R5bGVkXCIsXHJcbiAgICAgIFwiQGVtb3Rpb24vY2FjaGVcIiwgLy8gYWRkIFx1MjAxNCBpbnRlcm5hbCBkZXAsIG9mdGVuIHRoZSBvbmUgdHJpZ2dlcmluZyByZS1kaXNjb3ZlcnlcclxuICAgICAgXCJAZW1vdGlvbi9zZXJpYWxpemVcIiwgLy8gYWRkIFx1MjAxNCBzYW1lIHJlYXNvblxyXG4gICAgXSxcclxuICB9LFxyXG4gIHNlcnZlcjoge1xyXG4gICAgcG9ydDogMzAwMCxcclxuICAgIGhvc3Q6IHRydWUsXHJcbiAgICB3YXJtdXA6IHtcclxuICAgICAgY2xpZW50RmlsZXM6IFtcIi4vc3JjL0FwcC5qc3hcIiwgXCIuL3NyYy9tYWluLmpzeFwiXSxcclxuICAgIH0sXHJcbiAgfSxcclxuICBidWlsZDoge1xyXG4gICAgc291cmNlbWFwOiB0cnVlLCAvLyByZXF1aXJlZCBmb3IgU2VudHJ5IHNvdXJjZSBtYXBzXHJcbiAgICByb2xsdXBPcHRpb25zOiB7XHJcbiAgICAgIG91dHB1dDoge1xyXG4gICAgICAgIG1hbnVhbENodW5rczoge1xyXG4gICAgICAgICAgYW50ZDogW1wiYW50ZFwiXSxcclxuICAgICAgICAgIFwibXVpLXZlbmRvclwiOiBbXHJcbiAgICAgICAgICAgIFwiQG11aS9tYXRlcmlhbFwiLFxyXG4gICAgICAgICAgICBcIkBtdWkvbWF0ZXJpYWwvc3R5bGVzXCIsXHJcbiAgICAgICAgICAgIFwiQGVtb3Rpb24vcmVhY3RcIixcclxuICAgICAgICAgICAgXCJAZW1vdGlvbi9zdHlsZWRcIixcclxuICAgICAgICAgIF0sXHJcbiAgICAgICAgICBcInJlYWN0LXZlbmRvclwiOiBbXCJyZWFjdFwiLCBcInJlYWN0LWRvbVwiLCBcInJlYWN0LXJvdXRlci1kb21cIl0sXHJcbiAgICAgICAgfSxcclxuICAgICAgfSxcclxuICAgIH0sXHJcbiAgfSxcclxufSk7XHJcbiJdLAogICJtYXBwaW5ncyI6ICI7QUFBc1MsU0FBUyxvQkFBb0I7QUFDblUsT0FBTyxXQUFXO0FBQ2xCLE9BQU8sVUFBVTtBQUNqQixPQUFPLG1CQUFtQjtBQUMxQixPQUFPLGlCQUFpQjtBQUp4QixJQUFNLG1DQUFtQztBQU96QyxJQUFPLHNCQUFRLGFBQWE7QUFBQSxFQUMxQixTQUFTLENBQUMsTUFBTSxHQUFHLGNBQWMsR0FBRyxZQUFZLENBQUM7QUFBQSxFQUNqRCxTQUFTO0FBQUEsSUFDUCxPQUFPO0FBQUEsTUFDTDtBQUFBLFFBQ0UsTUFBTTtBQUFBLFFBQ04sYUFBYSxLQUFLLFFBQVEsa0NBQVcsS0FBSztBQUFBLE1BQzVDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQSxFQUNBLGNBQWM7QUFBQSxJQUNaLFNBQVM7QUFBQSxNQUNQO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQTtBQUFBLE1BQ0E7QUFBQTtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFDQSxRQUFRO0FBQUEsSUFDTixNQUFNO0FBQUEsSUFDTixNQUFNO0FBQUEsSUFDTixRQUFRO0FBQUEsTUFDTixhQUFhLENBQUMsaUJBQWlCLGdCQUFnQjtBQUFBLElBQ2pEO0FBQUEsRUFDRjtBQUFBLEVBQ0EsT0FBTztBQUFBLElBQ0wsV0FBVztBQUFBO0FBQUEsSUFDWCxlQUFlO0FBQUEsTUFDYixRQUFRO0FBQUEsUUFDTixjQUFjO0FBQUEsVUFDWixNQUFNLENBQUMsTUFBTTtBQUFBLFVBQ2IsY0FBYztBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsWUFDQTtBQUFBLFlBQ0E7QUFBQSxVQUNGO0FBQUEsVUFDQSxnQkFBZ0IsQ0FBQyxTQUFTLGFBQWEsa0JBQWtCO0FBQUEsUUFDM0Q7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFDRixDQUFDOyIsCiAgIm5hbWVzIjogW10KfQo=
