#!/usr/bin/env bash
#!/bin/sh
set -e
echo "this is build shell"

echo "PROJECT_NAME: "${PROJECT}
echo "PROJECT_NAME: $PROJECT"
echo "PROJECT_NAME: ${PROJECT}"

META_HOME=`cd $(dirname $0); pwd -P`
export META_HOME=`cd $(dirname $0); pwd -P`

cd $META_HOME

npm install
npm run build

cd ./server
npm install
