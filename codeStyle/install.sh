#!/usr/bin/env bash

work_path=$(dirname $0)
file=${work_path}/../.git/hooks/commit-msg
cp ${work_path}/commit-msg.sh $file

if [ -f $file ];then
    echo "INSTALL SUCCESS!"
else
    echo "INSTALL FAILED!"
fi
