import { defineConfig } from "vite";

export default defineConfig({
  server: {
    host: "0.0.0.0"
  },
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        auth: "auth.html",
        games: "games.html",
        quickTap: "quick-tap.html",
        brainMatch: "brain-match.html",
        blockPuzzle: "block-puzzle.html"
      }
    }
  }
});