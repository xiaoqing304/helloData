#!/bin/sh
#
# 在 git commit 的时候，用来检测Commit提交是否合理
# 此文件遵从Android组 Git提交规范，来进行 Commit信息检测 规范请参考 https://moji.wemomo.com/wiki/39690

MERGE_REGEX="^(Merge)"
REVERT_REGEX="^(Revert)"
COMMON_REGEX="^((需求|修改|删除|修复|重构|优化|格式)：)"

#获得Commit提交信息
commit_msg=$(cat "${1:?没有Commit信息}")

if [[ $commit_msg =~ $COMMON_REGEX ]] || [[ $commit_msg =~ $REVERT_REGEX ]] || [[ $commit_msg =~ $MERGE_REGEX ]]
	then
	echo 'Commit match'
else
	cat <<EOF

# 提交失败: Commit格式不合格，请按照规范提交!!!
# 规范在这里 https://moji.wemomo.com/doc#/book/jHynLO/124518

EOF
exit -1
fi
