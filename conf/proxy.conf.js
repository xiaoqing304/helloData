const process = require('process')

const TARGET_URL = process.env.DEV_PROXY_URL || 'http://dw010.rw.momo.com:10001';

console.log('[PROXY]', TARGET_URL);
const headers = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/107.0.0.0 Safari/537.36',
  'sec-ch-ua': `"Google Chrome";v="107", "Chromium";v="107", "Not=A?Brand";v="24"`,
  'sec-ch-ua-mobile': '?0',
  'sec-ch-ua-platform': `"macOS"`,
  'sec-fetch-dest': 'document',
  'sec-fetch-mode': 'navigate',
  'sec-fetch-site': 'none',
  'sec-fetch-user': '?1',
  'upgrade-insecure-requests': '1'

}

module.exports = {
  '/thor': {
    'target': TARGET_URL,
    'secure': false,
    'ws': true,
    'changeOrigin': true,
    'headers': headers,
    // onProxyReqWs(proxyReq, req, socket, options, head) {
    //   proxyReq.setHeader('cookie', `webauth_at=${auth.getWebAuthAtCookie()}`);
    // },
    'logLevel': 'debug',
  },
  '/argosdata': {
    'target': TARGET_URL,
    'secure': false,
    'changeOrigin': true,
    'headers': headers
  },
  '/actuator': {
    'target': TARGET_URL,
    'secure': false,
    'changeOrigin': true,
    'headers': headers
  },
  '/tsp': {
    'target': TARGET_URL,
    'secure': false,
    'changeOrigin': true,
    'headers': headers
  },
  '/javapoints': {
    'target': TARGET_URL,
    'secure': false,
    'changeOrigin': true,
    'ws': true,
  },
  '/_img': {
    'target': 'https://img.momocdn.com',
    'secure': false,
    'changeOrigin': true,
    pathRewrite: {
      '/_img': ''
    },
    'headers': {
      referer: ''
    }
  },
  '/_PROXY_ARGOS': {
    'target': TARGET_URL,
    'secure': false,
    'changeOrigin': true,
  },
}
