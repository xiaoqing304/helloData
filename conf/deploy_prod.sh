#!/usr/bin/env bash

git pull
npm run build
rm -rf /www/thor/
cp -r /home/hdp-data/project/tantan-frontend-thor/dist/tantan-frontend-thor /www/thor/
