SERVICE_NAME := frontend-v2.thor.dm

PACKAGE_DIR := $(CURDIR)/package

clean:
	command rm -rf $(PACKAGE_DIR)
	command rm -rf assembly
	command rm -f $(SERVICE_NAME).tar.gz
	@echo "clean success"

pack:
	command npm config set proxy=http://proxy-build.p1staff.com:1338
	command npm config set registry https://registry.npm.taobao.org
	command npm install && npm run build
	command cd server
	command npm install
	command cd ..
	command mkdir assembly
	command mkdir -p $(PACKAGE_DIR) && rm -rf $(PACKAGE_DIR)/*
	command cp -r pm assembly
	command cp -r server assembly
	command cp -r dist assembly
	command cp pm2.config.js assembly
	command cp package.json assembly
	command cp start.sh assembly
	command tar -zcf $(SERVICE_NAME).tar.gz -C assembly .
	command cp $(SERVICE_NAME).tar.gz $(PACKAGE_DIR)/$(SERVICE_NAME).tar.gz
	@echo "build success"

# 检测到您所填写的git仓库已存在
# 您可在此直接修改Makefile以便让其支持对新服务的构建，或者工单完成后自行修改Makefile
# 有疑问请联系平台开发
