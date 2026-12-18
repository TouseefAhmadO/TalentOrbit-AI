export default {
  server: {
    proxy: {
      "/calendar": "http://127.0.0.1:8210",
      "/api": "http://127.0.0.1:8210",
    },
  },
};
