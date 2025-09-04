# TantanFrontendThor

This project was generated with [Angular CLI](https://github.com/angular/angular-cli)

## 环境配置

```bash
# 安装node

# linux centos环境下
curl --silent --location https://rpm.nodesource.com/setup_12.x | sudo bash -
# mac环境下
brew install node

# 安装依赖
npm install
```

## 开发

#### 配置开发者账号密码
在项目根目录下创建developer.conf.json文件. 内容为个人的公司统一登录账号密码。    
该文件是gitignore的， 请不要把该文件提交到仓库。
```json
{
  "username": "your name",
  "password": "your password"
}
```
*也可以跳过此步骤，在页面中更新cookie `webauth_at=XXX`。 cookie可以从正式环境页面中获取。*
#### 运行项目
```bash
npm run start
```

也可以通过以下方式启动项目，接口会被代理到对应地址。配置文件在`/conf/proxy.conf.js`，线上环境慎用避免污染数据。 

```bash
# 代理指向staging环境
npm start:stg
# or
# 代理指向正式环境
npm start:pro

# or
# 指定代理地址环境变量 DEV_PROXY_URL=接口地址(如：https://staging-thor.p1staff.com)，后执行
npm start
```


## Update dependencies

```bash
# update detail
ng update
# update now
ng update --all --force

# 更新所有需要安装的组件
npm install

# 如果出现 permission denied,mkdir'......xxx/build' error
npm install --unsafe-perm
```

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory. Use the `--prod` flag for a production build.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via [Protractor](http://www.protractortest.org/).

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI README](https://github.com/angular/angular-cli/blob/master/README.md).
