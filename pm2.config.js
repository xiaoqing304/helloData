module.exports = {
  apps: [{
    name: "hellodata-fe-server",
    script: "./server/index.js",
    env: {
      NODE_ENV: "development"
    },
    env_production: {
      NODE_ENV: "production",
      PROXY_TARGET: "thor.vip.p1staff.com"
    },
    env_staging: {
      NODE_ENV: "staging",
      PROXY_TARGET: "10.168.5.160:7097"
    }
  }]
}
