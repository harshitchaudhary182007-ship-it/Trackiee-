import { leaderboard } from "./leaderboard-api.js";
function install(server) {
  server.middlewares.use(leaderboard());
}
export default {
  plugins: [
    {
      name: "trackiee-api",
      configureServer: install,
      configurePreviewServer: install,
    },
  ],
};
