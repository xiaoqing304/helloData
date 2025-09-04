module.exports = {
  apps: [{
    name: "hellodata-fe-server",
    script: "./index.js",
    "error_file"  : "/home/logs/err.log",
    "out_file"    : "/home/logs/out.log",
    "pid_file"    : "/home/logs/pid.pid",
    "merge_logs"  : true,
    "log_date_format" : "YYYY-MM-DD HH:mm:ss.SSS",
    env_public: {
      "APP_IN_PUBLIC": 'TRUE'
    }
  }]
}
