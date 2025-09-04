#!/bin/bash
set -e
echo "this is start shell"

echo "PROJECT_NAME: "${PROJECT}

META_HOME=`cd $(dirname $0); pwd -P`
export META_HOME=`cd $(dirname $0); pwd -P`

cd $META_HOME

pid=`ps -ef | grep 'node server/index.js' | head -n 1 | awk -F ' ' '{print $2}'`

if [ ! -n "$pid" ]; then
  echo "Service is not running"
else
  echo "kill $pid"
  kill "$pid"
fi

