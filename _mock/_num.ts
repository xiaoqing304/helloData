import { MockRequest } from '@delon/mock';

function getUser(query) {
  if (query.date) {
    return {
      meta: {
        code: 0,
        message: '',
        version: '1.0'
      },
      data: {
        metrics: [
          {
            [query.metrics]: 1000000000,
            date: '2019-04-16',
          },
        ]
      }
    };
  }
  return {
    meta: {
      code: 0,
      message: '',
      version: '1.0'
    },
    data: {
      metrics: [
        {
          [query.metrics]: 2234222000,
          date: '2019-05-13'
        },
        {
          [query.metrics]: 1000000023,
          date: '2019-05-12'
        },
        {
          [query.metrics]: 2000,
          date: '2019-05-11'
        },
        {
          [query.metrics]: 10000000000,
          date: '2019-05-10'
        },
        {
          [query.metrics]: 2000,
          date: '2019-05-09'
        },
        {
          [query.metrics]: 10000000000,
          date: '2019-05-08'
        },
        {
          [query.metrics]: 20002324229,
          date: '2019-05-07'
        },
        {
          [query.metrics]: 10002300000,
          date: '2019-05-06'
        },
      ],
      dimension: {
        os: 'android',
        gender: 'famale'
      },
      daterange: {
        startdate: '2019-04-15',
        enddate: '2019-05-15'
      }
    }
  };
}

function getRetention(query) {
  if (query.date) {
    return {
      meta: {
        code: 0,
        message: '',
        version: '1.0'
      },
      data: {
        metrics: [
          {
            [query.metrics]: 350,
            date: '2019-04-15',
          }
        ]
      }
    };
  }
  return {
    meta: {
      code: 0,
      message: '',
      version: '1.0'
    },
    data: {
      metrics: [
        {
          total: 242386,
          [query.metrics]: [
            {
              value: 0.57,
              activedate: '2019-05-02'
            }
          ],
          date: '2019-05-03',
        },
        {
          total: 127881,
          [query.metrics]: [
            {
              value: 0.43,
              activedate: '2019-04-30'
            }, {
              value: 0.61,
              activedate: '2019-05-01'
            }
          ],
          date: '2019-05-02',
        },
        {
          total: 1278234,
          [query.metrics]: [
            {
              value: 0.37,
              activedate: '2019-04-28'
            }, {
              value: 0.48,
              activedate: '2019-04-29'
            }, {
              value: 0.63,
              activedate: '2019-04-30'
            }
          ],
          date: '2019-05-01',
        },
        {
          total: 1278234,
          [query.metrics]: [
            {
              value: 0.32,
              activedate: '2019-04-26'
            }, {
              value: 0.41,
              activedate: '2019-04-27'
            }, {
              value: 0.48,
              activedate: '2019-04-28'
            }, {
              value: 0.61,
              activedate: '2019-04-29'
            }
          ],
          date: '2019-04-30',
        },
        {
          total: 1278234,
          [query.metrics]: [
            {
              value: 0.32,
              activedate: '2019-04-26'
            }, {
              value: 0.41,
              activedate: '2019-04-27'
            }, {
              value: 0.48,
              activedate: '2019-04-28'
            }, {
              value: 0.61,
              activedate: '2019-04-29'
            }, {
              value: 0.61,
              activedate: '2019-04-28'
            }
          ],
          date: '2019-04-29',
        },
        {
          total: 1278234,
          [query.metrics]: [
            {
              value: 0.21,
              activedate: '2019-04-26'
            }, {
              value: 0.27,
              activedate: '2019-04-27'
            }, {
              value: 0.31,
              activedate: '2019-04-28'
            }, {
              value: 0.34,
              activedate: '2019-04-29'
            }, {
              value: 0.38,
              activedate: '2019-04-29'
            }, {
              value: 0.41,
              activedate: '2019-04-27'
            }
          ],
          date: '2019-04-28',
        },
        {
          total: 1278234,
          [query.metrics]: [
            {
              value: 0.21,
              activedate: '2019-04-26'
            }, {
              value: 0.27,
              activedate: '2019-04-27'
            }, {
              value: 0.31,
              activedate: '2019-04-28'
            }, {
              value: 0.34,
              activedate: '2019-04-29'
            }, {
              value: 0.38,
              activedate: '2019-04-29'
            }, {
              value: 0.41,
              activedate: '2019-04-26'
            }, {
              value: 0.45,
              activedate: '2019-04-26'
            }
          ],
          date: '2019-04-27',
        },
        {
          total: 1278234,
          [query.metrics]: [
            {
              value: 0.21,
              activedate: '2019-04-26'
            }, {
              value: 0.27,
              activedate: '2019-04-27'
            }, {
              value: 0.31,
              activedate: '2019-04-28'
            }, {
              value: 0.34,
              activedate: '2019-04-29'
            }, {
              value: 0.38,
              activedate: '2019-04-29'
            }, {
              value: 0.41,
              activedate: '2019-04-26'
            }, {
              value: 0.45,
              activedate: '2019-04-27'
            }, {
              value: 0.49,
              activedate: '2019-04-25'
            }
          ],
          date: '2019-04-26',
        },
        {
          total: 1278234,
          [query.metrics]: [
            {
              value: 0.21,
              activedate: '2019-04-26'
            }, {
              value: 0.27,
              activedate: '2019-04-27'
            }, {
              value: 0.31,
              activedate: '2019-04-28'
            }, {
              value: 0.34,
              activedate: '2019-04-29'
            }, {
              value: 0.38,
              activedate: '2019-04-29'
            }, {
              value: 0.41,
              activedate: '2019-04-26'
            }, {
              value: 0.45,
              activedate: '2019-04-27'
            }, {
              value: 0.49,
              activedate: '2019-04-28'
            }, {
              value: 0.55,
              activedate: '2019-04-24'
            }
          ],
          date: '2019-04-25',
        },
        {
          total: 1278234,
          [query.metrics]: [
            {
              value: 0.21,
              activedate: '2019-04-26'
            }, {
              value: 0.27,
              activedate: '2019-04-27'
            }, {
              value: 0.31,
              activedate: '2019-04-28'
            }, {
              value: 0.34,
              activedate: '2019-04-29'
            }, {
              value: 0.38,
              activedate: '2019-04-29'
            }, {
              value: 0.41,
              activedate: '2019-04-26'
            }, {
              value: 0.45,
              activedate: '2019-04-27'
            }, {
              value: 0.49,
              activedate: '2019-04-28'
            }, {
              value: 0.55,
              activedate: '2019-04-29'
            }, {
              value: 0.61,
              activedate: '2019-04-23'
            }
          ],
          date: '2019-04-24',
        }
      ],
      retentionrange: '10d',
      daterange: {
        startdate: '2019-04-24',
        enddate: '2019-05-03'
      }
    }
  };
}

function getGmv(query) {
  return {
    meta: {
      code: 0,
      message: '',
      version: '1.0'
    },
    data: {
      metrics: [
        {
          [query.metrics]: 2234222000,
          date: '2019-05-13'
        },
        {
          [query.metrics]: 1000000023,
          date: '2019-05-12'
        },
        {
          [query.metrics]: 2000,
          date: '2019-05-11'
        },
        {
          [query.metrics]: 10000000000,
          date: '2019-05-10'
        },
        {
          [query.metrics]: 2000,
          date: '2019-05-09'
        },
        {
          [query.metrics]: 10000000000,
          date: '2019-05-08'
        },
        {
          [query.metrics]: 20002324229,
          date: '2019-05-07'
        },
        {
          [query.metrics]: 10002300000,
          date: '2019-05-06'
        },
      ]
    }
  };
}

export const USERS = {
  '/users': (req: MockRequest) => getUser(req.queryString),
  '/retention': (req: MockRequest) => getRetention(req.queryString),
  '/gmv': (req: MockRequest) => getGmv(req.queryString),
  '/app_version': {
    meta: {
      code: 0,
      message: '',
      version: '1.0'
    },
    data: {
      app_version: ['3.1.7.3', '3.2.3.4', '2.1.3.7'],
      date: '2019-04-15'
    }
  },
};
