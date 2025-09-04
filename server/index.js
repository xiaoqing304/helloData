const path = require('path')
const Koa = require('koa');
const proxy = require('koa-proxies');
const send = require('koa-send');
const koaStatic = require('koa-static');
// const HttpProxy = require('http-proxy');
// const base64 = require('base-64')
// const utf8 = require('utf8')
const axios = require('axios');
const {stringify} = require("querystring");
const app = new Koa();

const port = process.env.PORT || 3000;
const staticPath = path.join(__dirname, '../dist/tantan-frontend-thor');
log(`MODE: APP_IN_PUBLIC ${process.env.APP_IN_PUBLIC === 'TRUE'}`)
const TOKEN_KEY = 'point-aegis-token';
const matchXiaoZhiReg = /&access_code=(\w+)/;
app.use(async (ctx, next) => {
  if (ctx.path.startsWith('/debug/')) {
    ctx.body = ''
  } else if (process.env.APP_IN_PUBLIC === 'TRUE') {
    if (ctx.path === '/assets/logo.png') {
      await send(ctx, '/assets/logo.png', {root: staticPath})
    } else if (ctx.path === '/unauthorized') {
      ctx.append('Set-Cookie', `access_code=; Path=/; Max-Age=0; HttpOnly`);
      ctx.body = '用户未获得授权或授权已过期, 尝试从小挚重新进入。'
    } else if (ctx.originalUrl.match(matchXiaoZhiReg)) {
      const code = ctx.originalUrl.match(matchXiaoZhiReg)[1];
      ctx.append('Set-Cookie', `access_code=${code}; Path=/; Max-Age=21600; HttpOnly`);
      const redirectUrl = ctx.originalUrl.replace(`&access_code=${code}`, '');
      log(`${ctx.method} ${ctx.status} ${ctx.host}${ctx.originalUrl}; Code: ${code}; Redirect To: ${redirectUrl}`)
      ctx.redirect(ctx.origin + redirectUrl)
    } else if (ctx.cookies.get('access_code')){
      await next()
    } else {
      log(`${ctx.method} ${ctx.status} ${ctx.hostname}${ctx.originalUrl} ${ctx.ip}`)
      ctx.body = '请通过小挚访问'
    }
  } else {
    await next()
  }
})
//log
app.use(async (ctx, next) => {
  if (ctx.path === '/screenshot_download') {
    await downloadDashboard(ctx);
  } else {
    try {
      await next();
      const contentType = ctx.res.getHeader('content-type');
      if (contentType && String(contentType).includes('text/html')) {
        ctx.set('Cache-Control', "private, no-store, no-cache, must-revalidate, proxy-revalidate");
      }
      if (!/\.\w+$/.test(ctx.path)) {
        log(`${ctx.method} ${ctx.status} ${ctx.url}`)
      }
    } catch (e) {
      if (e && e.statusCode) {
        log(`${ctx.method} ${e.statusCode} ${ctx.url}`)
      } else {
        console.error(e)
      }
    }
  }
})

// 代理后端接口
const BE_PATH = '/javapoints'
app.use(proxy(BE_PATH, (params, ctx) => {
  const target = getBackendProxy(ctx);
  const rewrite = backendProxyPathRewrite(ctx);
  const headers = {}
  if (ctx.query[TOKEN_KEY]) {
    headers[TOKEN_KEY] = ctx.query[TOKEN_KEY];
  }
  log('PROXY_BE_URL => ' + target + rewrite)
  return {target, rewrite: () => rewrite, changeOrigin: true, ws: true, headers};
}))

// 代理图片
const IMG_PATH = '/_img'
app.use(proxy(IMG_PATH, {
  target: 'https://img.momocdn.com',
  rewrite: (path) => path.replace(IMG_PATH, ''),
  changeOrigin: true,
  headers: {referer: ''}
}))

// argos代理 报警、推送相关
const ARGOS_PATH = '/_PROXY_ARGOS';
app.use(proxy(ARGOS_PATH, {
  target: 'http://argos.vip.p1staff.com',
  rewrite: (path) => path.replace(ARGOS_PATH + '/thor', ''),
  changeOrigin: true,
}))

app.use(koaStatic(staticPath, {maxAge: 24 * 3600 * 1000}));

app.use(async (ctx) => {
  ctx.set('Cache-Control', "private, no-store, no-cache, must-revalidate, proxy-revalidate");
  await send(ctx, 'index.html', {root: staticPath});
})

const server = app.listen(port, () => {
  log(`server start: http://localhost:${port}`)
})

// server.on("upgrade", (req, socket, head) => {
//   const target = getWsProxy(req)
//   console.log(req.url, req.headers.host);
//   log('WebSocket Proxy => ' + target)
//   proxy.proxy.ws(req, socket, head, { changeOrigin: true, ws: true, logs: true, target}, err => {
//     console.error(err);
//   });
// });

function currentDate() {
  const date = new Date();
  return `${date.getFullYear()}-${pS(date.getMonth() + 1)}-${pS(date.getDate())} ${pS(date.getHours())}:${pS(date.getMinutes())}:${pS(date.getSeconds())},${pS(date.getMilliseconds(), 3)}`
}

function pS(v, n = 2) {
  return String(v).padStart(n, '0');
}

function log(s) {
  console.log(`${currentDate()} INFO hellodata-fe-prod: ${s}`)
}


function getBackendProxy(ctx) {
  const isIDC = !!ctx.cookies.get('ENV_IDC')
  return `http://${getProxyHost(ctx.host, isIDC)}`;
}

function getWsProxy(req) {
  const host = req.headers.host || '';
  const cookieStr = req.headers.cookie || '';
  return `ws://${getProxyHost(host, cookieStr.includes('ENV_IDC='))}`
}

function getProxyHost(reqHost, isIDC) {
  let host;
  if (reqHost.endsWith(':10001')) {
    host = isIDC ? 'staging-thor.vip.p1staff.com' : 'beta-datainf-point-gateway.momo.com'
  } else {
    host = isIDC ? 'thor.vip.p1staff.com' : 'hellodata-gateway.momo.com'
  }
  return host;
}

async function downloadDashboard(ctx) {
  try {
    const {token, id} = ctx.query

    const beHost = getProxyHost(ctx.host, false)

    console.log('Download Req Host:', beHost)
    const [res, appRes] = await Promise.all([
      axios.get(`http://${beHost}/javapoints/thor/thor/user/info`, {headers: {[TOKEN_KEY]: token}}),
      axios.get(`http://${beHost}/javapoints/thor/thor/hellodata/apps`, {headers: {[TOKEN_KEY]: token}})
    ])
    const username = res.data.data.username;
    const hasPermission = appRes.data.data.some(i => i.projectScheme === id.split('-')[0] && i.role !== 'deny')
    console.log('Download Req Username', username, 'hasPermission: ', hasPermission)
    if (hasPermission) {
      const url = getScreenshotURL(ctx.host, id, username);
      const res = await axios.get(url, {responseType: 'arraybuffer', headers: {cookie: 'tt_sso_auth_at=VuhgAKOA5fRw9lBQLEa2kfSV5dZkhyGHwfFLSOhXoAB9rNrJqhRTOV26dRxxfOvlwPj3QRSMyamefP1dZVdgRHNaWG4sJSkGeZ0muc4tYuDgx8sCmCMwO87jPv8PvY76okBsog=='}});
      if (res.status === 200) {
        ctx.type = 'image/png';
      }
      ctx.body = res.data
      ctx.status = res.status
    } else {
      ctx.body = '无权限';
      ctx.status = 401;
    }
  } catch (e) {
    console.error(e);
    ctx.body = '错误: ' + e.toString();
    ctx.status = 500;
  }
}

function getScreenshotURL(reqHost, dashboardId, username, timestamp = Date.now()) {
  const host = reqHost.endsWith(':10001') ? '10.168.5.160:3005' : 'thor-screenshot.vip.p1staff.com'
  return `http://${host}/screenshot/hellodata/dashboard_sync/${dashboardId}?username=${username}&timestamp=${timestamp}`
}

function backendProxyPathRewrite(ctx) {
  const path = ctx.url;
  return !ctx.cookies.get('ENV_IDC') ? path : path.replace(BE_PATH + '/thor', '');
}
