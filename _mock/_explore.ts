import { MockRequest } from '@delon/mock';

function getDatasets(query) {
  return {
    meta: {
      code: 0,
      message: '',
      version: '1.0'
    },
    data: {
      datasets: ['eventlog']
    }
  };
}

function getDimension(query) {
  return {
    meta: {
      code: 0,
      message: '',
      version: '1.0'
    },
    data: {
      table_fields: [
        { name: '同name', id: 5, field_type: 'original_column' },
        { name: '请求响应码', id: 6, field_type: 'original_column' },
        { name: '事件名称', id: 7, field_type: 'original_column' },
        { name: '事件时间', id: 8, field_type: 'original_column' },
        { name: '是否测试', id: 9, field_type: 'original_column' },
        { name: 'data原始结构', id: 10, field_type: 'original_column' },
        { name: '请求类型', id: 11, field_type: 'original_column' },
        { name: 'source原始结构', id: 12, field_type: 'original_column' },
        { name: '是否前端事件', id: 13, field_type: 'original_column' },
        { name: '请求主机名', id: 14, field_type: 'original_column' },
        { name: '发送方用户ID', id: 15, field_type: 'original_column' },
        { name: '事件类型', id: 16, field_type: 'original_column' },
        { name: '发送方性别', id: 17, field_type: 'original_column' },
        { name: '发送方状态', id: 18, field_type: 'original_column' },
        { name: '发送方年龄', id: 19, field_type: 'original_column' },
        { name: '发送方搜索半径', id: 20, field_type: 'original_column' },
        { name: '发送方搜索性别', id: 21, field_type: 'original_column' },
        { name: '发送方搜索最大年龄', id: 22, field_type: 'original_column' },
        { name: '发送方用户的经度', id: 23, field_type: 'original_column' },
        { name: '发送方用户的纬度', id: 24, field_type: 'original_column' },
        { name: '发送方所在的省份ID', id: 25, field_type: 'original_column' },
        { name: '发送方所在的城市ID', id: 26, field_type: 'original_column' },
        { name: '接收方用户ID', id: 27, field_type: 'original_column' },
        { name: '接受方的data原始结构', id: 28, field_type: 'original_column' },
        { name: '接收方用户状态', id: 29, field_type: 'original_column' },
        { name: '接收方用户年龄', id: 30, field_type: 'original_column' },
        { name: '接收方搜索性别条件', id: 31, field_type: 'original_column' },
        {
          name: '接收方搜索最大年龄条件',
          id: 32,
          field_type: 'original_column'
        },
        { name: '接收方搜索半径条件', id: 33, field_type: 'original_column' },
        { name: '接受方所在的国家ID', id: 34, field_type: 'original_column' },
        { name: '接受方所在的省份ID', id: 35, field_type: 'original_column' },
        { name: '接收方所在的街区ID', id: 36, field_type: 'original_column' },
        { name: '设备token', id: 37, field_type: 'original_column' },
        { name: 'tantan_app版本', id: 38, field_type: 'original_column' },
        { name: '探探app渠道信息', id: 39, field_type: 'original_column' },
        { name: '手机操作系统信息', id: 40, field_type: 'original_column' },
        { name: '是否测试设备', id: 41, field_type: 'original_column' },
        { name: 'ab组信息', id: 42, field_type: 'original_column' },
        { name: '事件ID', id: 43, field_type: 'original_column' },
        { name: '事件版本', id: 44, field_type: 'original_column' },
        { name: '请求耗时', id: 45, field_type: 'original_column' },
        { name: '请求原始结构', id: 46, field_type: 'original_column' },
        {
          name: '事件本身cause原始结构',
          id: 47,
          field_type: 'original_column'
        },
        { name: '发送方popularity', id: 48, field_type: 'original_column' },
        { name: '发送方搜索最小年龄', id: 49, field_type: 'original_column' },
        { name: '发送方用户原始结构', id: 50, field_type: 'original_column' },
        { name: '发送方所在的国家ID', id: 51, field_type: 'original_column' },
        { name: '发送方所在的街区ID', id: 52, field_type: 'original_column' },
        { name: '接收方用户性别', id: 53, field_type: 'original_column' },
        {
          name: '接收方用户的popularity',
          id: 54,
          field_type: 'original_column'
        },
        {
          name: '接收方搜索最小年龄条件',
          id: 55,
          field_type: 'original_column'
        },
        { name: '接收方所在的城市ID', id: 56, field_type: 'original_column' },
        { name: '探探app构建信息', id: 57, field_type: 'original_column' },
        { name: '设备访问token', id: 58, field_type: 'original_column' }
      ]
    }
  };
}

function getChartData(query) {
  return {
    meta: {
      code: 0,
      message: '',
      version: '1.0'
    },
    data: {
      result: {
        time: [
          '1560009600',
          '1560096000',
          '1560182400',
          '1560268800',
          '1560355200',
          '1560441600',
          '1560528000',
          '1560614400',
          '1560700800',
          '1560787200'
        ], // 升序排列，精确到秒的时间戳
        data: [
          {
            name: 'Count Events',
            metrics: [11, 11, 15, 13, 30, 28, 16, 23, 31, 16]
          },
          {
            name: 'Sum 滑动次数',
            metrics: [1, -2, 2, 5, 6, 2, 7, 10, 9, 3]
          },
          {
            name: 'Unique actor',
            metrics: [7, 3, 6, 10, 27, 25, 19, 24, 31, 22]
          }
        ],
        elapsed: 1000, // 单位 ms
        sample_rate: 0.1,
        progress: 100 // 后端转成0~100的整数
      }
    }
  };
}

// export const EXPLORE = {
//   '/explorer/datasets': (req: MockRequest) => getDatasets(req.queryString),
//   '/table/table_fields': (req: MockRequest) => getDimension(req.queryString),
//   '/explorer/get_chart_data': (req: MockRequest) => getChartData(req.queryString)
// };
