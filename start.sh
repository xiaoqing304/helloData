#!/bin/bash
set -e
echo "this is start shell"

echo "PROJECT_NAME: "${PROJECT}

META_HOME=`cd $(dirname $0); pwd -P`
export META_HOME=`cd $(dirname $0); pwd -P`

cd $META_HOME/server

echo "Start run server..."

npm run start
