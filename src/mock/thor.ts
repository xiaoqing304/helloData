import * as Mock from 'mockjs';

const url = (path: string) => 'https://beta-datainf-point-gateway.wemomo.com/javapoints/thor' + path


Mock.mock(url('/thor/user/info'), {"data":{"username":"taorui7012","name":"陶锐","corp":"tantan","maintainer":true,"ext_info":"{\"lastTableId\":10,\"curCorp\":\"tantan\",\"dashboard_id\":\"\",\"xAxisTimeBase\":\"start\",\"showChainRatio\":true}","ldap_name":"taorui"},"meta":{"code":0,"message":"success","version":"1.0"}})
Mock.mock(url('/thor/log_access_page'), {"data":"success record","meta":{"code":0,"message":"success","version":"1.0"}})
Mock.mock(url('/actuator/prometheus'), `
# HELP thor_clickhouse_running 当前负载（Clickhouse引擎）
# TYPE thor_clickhouse_running gauge
thor_clickhouse_running 0.0
# HELP thor_high_watermark_seconds 最新数据截止到
# TYPE thor_high_watermark_seconds gauge
thor_high_watermark_seconds{table="compass.bl_user_api_event_detail",} 1.6786944E9
thor_high_watermark_seconds{table="compass.bl_snail_user_all_event_detail",} 1.6786998E9
thor_high_watermark_seconds{table="thor.thor_dwd_fusion_event_log",} 1.678699950366E9
thor_high_watermark_seconds{table="compass.bl_user_all_event_detail",} 1.678698E9
# HELP thor_online_users 当前在线人数
# TYPE thor_online_users gauge
thor_online_users 0.0
# HELP thor_livy_running 当前负载（Spark引擎）
# TYPE thor_livy_running gauge
thor_livy_running 0.0
`)

Mock.mock(url('/thor/table/tables'), {"data":[{"category_info":{"0":{"uneditable":"false","name":"未知标签","id":"0","sort":"1"},"11":{"name":"momo用户标签","id":"11","sort":"11"},"1":{"color":"#25957b","name":"事件字段","id":"1","sort":"2"},"2":{"color":"#9147a5","name":"公共字段","id":"2","sort":"3"},"3":{"color":"#4a95b3","name":"业务参数","id":"3","sort":"4"},"14":{"color":"#30caff","name":"衍生字段","id":"14","sort":"12"},"4":{"color":"#3d9542","name":"用户属性","id":"4","sort":"5"},"5":{"color":"#5471c6","uneditable":"false","name":"个体指标","id":"5","sort":"7"},"6":{"color":"#604dbf","uneditable":"false","name":"自定义指标","id":"6","sort":"9"},"7":{"color":"#b1594a","uneditable":"false","name":"漏斗指标","id":"7","sort":"8"},"9":{"color":"#6b5e5e","uneditable":"false","name":"复合指标","id":"9","sort":"10"},"10":{"color":"#bdbd4e","uneditable":"false","name":"常用筛选","id":"10","sort":"6"}},"columns":5563,"name":"thor.thor_dwd_fusion_event_log","alias":"FusionEventLog","id":10,"type":"行为表","ext_info":"{\"start_time\":\"2022-06-19 00:00:00\",\"end_time\":\"2023-03-14 00:00:00\",\"comment\":\"探探数据源\",\"url\":\"https://confluence.p1staff.com/pages/viewpage.action?pageId=50983845\"}","status":"正常"},{"category_info":{"0":{"uneditable":"true","name":"未知标签"},"11":{"name":"自定义标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"3":{"name":"业务参数"},"14":{"name":"衍生字段"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":972,"name":"compass.bl_user_all_event_detail","alias":"陌陌客户端日志表","id":27,"type":"行为表","ext_info":"{\"start_time\":\"2022-11-01 00:00:00\",\"end_time\":\"2023-03-14 00:00:00\",\"comment\":\"陌陌客户端日志数据源\",\"url\":\"https://confluence.p1staff.com/pages/viewpage.action?pageId=188575811\"}","status":"正常"},{"category_info":{"0":{"uneditable":"true","name":"未知标签"},"11":{"name":"自定义标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"3":{"name":"业务参数"},"14":{"name":"衍生字段"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":291,"name":"compass.bl_snail_user_all_event_detail","alias":"SnailFusionEventLog","id":30,"type":"行为表","ext_info":"{\"start_time\":\"2022-11-22 00:00:00\",\"end_time\":\"2023-03-14 00:00:00\",\"comment\":\"蜗牛数据源\",\"url\":\"https://confluence.p1staff.com/pages/viewpage.action?pageId=188575811\"}","status":"正常"},{"category_info":{"0":{"uneditable":"true","name":"未知标签"},"11":{"name":"自定义标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"3":{"name":"业务参数"},"14":{"name":"衍生字段"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":18456,"name":"compass.bl_user_api_event_repartition_detail","alias":"陌陌API日志表","id":33,"type":"行为表","ext_info":"{\"start_time\":\"2023-03-10 00:00:00\",\"end_time\":\"2023-03-13 00:00:00\",\"comment\":\"陌陌API日志数据源\",\"url\":\"https://confluence.p1staff.com/pages/viewpage.action?pageId=188575811\"}","status":"正常"},{"category_info":{"0":{"uneditable":"true","name":"未知标签","id":"0"},"11":{"name":"momo用户标签","id":"11"},"1":{"name":"事件字段","id":"1"},"2":{"name":"公共字段","id":"2"},"3":{"name":"业务参数","id":"3"},"14":{"name":"衍生字段","id":"14"},"4":{"name":"用户属性","id":"4"},"5":{"uneditable":"true","name":"个体指标","id":"5"},"6":{"uneditable":"true","name":"自定义指标","id":"6"},"7":{"uneditable":"true","name":"漏斗指标","id":"7"},"9":{"uneditable":"true","name":"复合指标","id":"9"},"10":{"uneditable":"true","name":"常用筛选","id":"10"}},"columns":11,"name":"dwd.dwd_momo_user_match_a_d","alias":"用户画像表-from陌陌","id":20,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"通过设备id/手机号等途径关联到的momo用户标签\",\"url\":\"https://confluence.p1staff.com/pages/viewpage.action?pageId=23235313\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":6,"name":"dws.live_user_region_a_d","alias":"直播大区维度表","id":25,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"主要引入live_region\",\"url\":\"https://thor.p1staff.com/analysis/meta\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":20,"name":"da.fr_user_label_push_to_labelplatform","alias":"动态首帧用户行为表","id":26,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"1. 不划卡用户 - 过去7天访问动态的天数， 过去7天划卡的天数\\n2. 平台时长稀疏 - 过去7天平均平台时长（ 时长/活跃天数）\\n3. 社区重度用户 - 过去7天平均社区时长（thor上可以计算指标的除法么 - 譬如社区时长占比 = 社区时长/平台时长，是可以在平台上配置算出来，还是只能选择 社区时长占比 这个标签）\\n---\",\"url\":\"https://thor.p1staff.com/analysis/meta\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":23,"name":"tmp.tmp_userprofile_out","alias":"临时画像表-运营中台","id":17,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"主要引入latest_week_active_type\",\"url\":\"https://confluence.p1staff.com/pages/viewpage.action?pageId=23235313\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":16,"name":"compass.ml_kaka_user_compass_attr","alias":"kaka用户维表","id":31,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"无\",\"url\":\"https: //staging-thor.p1staff.com/analysis/meta\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":2,"name":"dim.dim_user_membership_i_d","alias":"探探用户特权表","id":34,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"主要引入membership[oDiamond]\",\"url\":\"https://thor.p1staff.com/analysis/meta\"}","status":"正常"},{"category_info":{"11":{"name":"momo标签","id":"11","sort":"14"},"14":{"name":"消费特征","id":"14","sort":"5"},"15":{"name":"活跃特征","id":"15","sort":"6"},"16":{"name":"用户质量","id":"16","sort":"7"},"0":{"uneditable":"false","name":"未知标签","id":"0","sort":"1"},"1":{"name":"人口属性","id":"1","sort":"3"},"2":{"name":"设备属性","id":"2","sort":"4"},"3":{"name":"兴趣偏好","id":"3","sort":"8"},"4":{"name":"基础标签","id":"4","sort":"2"},"5":{"uneditable":"false","name":"个体指标","id":"5","sort":"9"},"6":{"uneditable":"false","name":"自定义指标","id":"6","sort":"10"},"7":{"uneditable":"false","name":"漏斗指标","id":"7","sort":"11"},"9":{"uneditable":"false","name":"复合指标","id":"9","sort":"12"},"10":{"uneditable":"false","name":"常用筛选","id":"10","sort":"13"}},"columns":152,"name":"thor.thor_user_portrait_a","alias":"thor.thor_user_portrait_a","id":12,"type":"维度表：天级存档","ext_info":"{\"comment\":\"画像数据源\",\"url\":\"https://confluence.p1staff.com/pages/viewpage.action?pageId=84821115\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"false","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"false","name":"个体指标"},"6":{"uneditable":"false","name":"自定义指标"},"7":{"uneditable":"false","name":"漏斗指标"},"9":{"uneditable":"false","name":"复合指标"},"10":{"uneditable":"false","name":"常用筛选"}},"columns":57,"name":"thor.thor_dim_user_lookup_fusion","alias":"UserLookupFusion","id":13,"type":"维度表：天级存档","ext_info":"{\"comment\":\"用户信息表\",\"url\":\"https://confluence.p1staff.com/pages/viewpage.action?pageId=80724818\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":2,"name":"dwd.dwd_putong_market_yay_marketing_user_signup_tracking_a_d","alias":"marketing注册信息表","id":21,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"主要使用result_channel\",\"url\":\"https://thor.p1staff.com/analysis/meta\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":2,"name":"thor.app_user_portrait_risk_level_a_d","alias":"fake低危-oms运营中台","id":19,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"主要使用risk_tags\",\"url\":\"https://thor.p1staff.com/analysis/meta\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":31,"name":"compass.ml_snail_user_compass_attr","alias":"snail用户维表","id":32,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"无\",\"url\":\"https: //staging-thor.p1staff.com/analysis/meta\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":3,"name":"data_analytics.zbq_intl_live_room_recommend","alias":"主播进行百分位排序","id":24,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"主要使用percentile_rank\",\"url\":\"https://thor.p1staff.com/analysis/meta\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":78,"name":"compass.ml_user_compass_attr","alias":"陌陌用户维表","id":28,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"无\",\"url\":\"https://staging-thor.p1staff.com/analysis/meta\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"false","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"false","name":"个体指标"},"6":{"uneditable":"false","name":"自定义指标"},"7":{"uneditable":"false","name":"漏斗指标"},"9":{"uneditable":"false","name":"复合指标"},"10":{"uneditable":"false","name":"常用筛选"}},"columns":3,"name":"thor.thor_dim_user_media_source","alias":"media测试","id":16,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\" \",\"url\":\"https://staging-thor.p1staff.com/analysis/meta\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":2,"name":"da.fr_exp_user_momentcard_i_d","alias":"oms群发工具","id":36,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\" \",\"url\":\"https://thor.p1staff.com/analysis/meta\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":2,"name":"data_analytics.zhangnan_zechao_audio_user","alias":"语音房进入","id":23,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"type int COMMENT '圈人类型：1 Lost 2 Losting 3  Active_No_Paid 4 Active_Paid'\",\"url\":\"https://thor.p1staff.com/analysis/meta\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":2,"name":"data_analytics.zhangnan_status_sub_status","alias":"zhangnan_sub_status","id":22,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\"主要使用sub_status，取值为good-faceless-status-X (X =0 1 2 3)\",\"url\":\"https://meta.p1staff.com/comb/taskdev/236268\"}","status":"正常"},{"category_info":{"11":{"name":"自定义标签"},"0":{"uneditable":"true","name":"未知标签"},"1":{"name":"事件字段"},"2":{"name":"公共字段"},"14":{"name":"衍生字段"},"3":{"name":"业务参数"},"4":{"name":"用户属性"},"5":{"uneditable":"true","name":"个体指标"},"6":{"uneditable":"true","name":"自定义指标"},"7":{"uneditable":"true","name":"漏斗指标"},"9":{"uneditable":"true","name":"复合指标"},"10":{"uneditable":"true","name":"常用筛选"}},"columns":2,"name":"da.swl_lovesnail_app_coldstart_region_mau_alevel_filter_user_detail_i_d","alias":"蜗牛引流用户名单","id":35,"type":"维度表：仅最新版本","ext_info":"{\"comment\":\" \",\"url\":\"https://thor.p1staff.com/analysis/meta\"}","status":"正常"}],"meta":{"code":0,"message":"success","version":"1.0"}})
Mock.mock(url('/thor/hellodata/table_fields'), {
  "data": [
    {
      "id": 1092,
      "alias": "App内订单总数量[探探][后端]",
      "expression": null,
      "groupable": false,
      "aggregable": false,
      "deleted": false,
      "official": true,
      "experiment": false,
      "source_name": null,
      "field_type": "custom_metric",
      "data_type": null,
      "description": "探探App内订单总数量，event_id为order.paid表示主动购买，为order.renewed表示自动续费",
      "ck_expression": null,
      "actor_key": false,
      "time_key": false,
      "is_experiment": false,
      "category_type": 6,
      "category_order": null,
      "samples_default": false,
      "report_default": false,
      "table_id": 10
    }
  ],
  "meta": {
    "code": 0,
    "message": "success",
    "version": "1.0"
  }
})


Mock.mock(url('/thor/hellodata/params'), {
  "data": [
    {
      "id": 7985,
      "alias": "quick_event_id",
      "expression": null,
      "groupable": false,
      "aggregable": false,
      "deleted": false,
      "official": null,
      "experiment": false,
      "source_name": "quick_event_id",
      "field_type": "original_column",
      "data_type": "string",
      "description": "辅助字段，用于快速限定埋点范围",
      "ck_expression": null,
      "actor_key": false,
      "time_key": false,
      "is_experiment": false,
      "category_type": 1,
      "category_order": null,
      "samples_default": false,
      "report_default": false,
      "table_id": 10
    }
  ],
  "meta": {
    "code": 0,
    "message": "success",
    "version": "1.0"
  }
})

Mock.mock(url('/thor/hellodata/crowds'), {
  "data": [
    {
      "id": 958,
      "cohortIds": "",
      "nameSpace": "oms",
      "nameSpaceZh": null,
      "name": "迁移测试",
      "managers": "weiwenda",
      "creator": "weiwenda6821",
      "createTime": 1677134165639,
      "updater": "weiwenda6821",
      "updateTime": 1677134197357,
      "expiredTime": null,
      "crowdType": 2,
      "crowdStatus": 3,
      "crowdSize": null,
      "needApiService": true,
      "ruleForRedis": "{\"type\":\"logical\",\"operator\":\"AND\",\"filters\":[{\"type\":\"logical\",\"operator\":\"AND\",\"filters\":[{\"type\":\"compare\",\"dimension\":{\"type\":\"pg_column\",\"sql_id\":1000105,\"value_sql\":\"select coalesce(sum(agg_0), 0) from user_behaviour_1000105 where window_start < (date_trunc('day', now()) + interval '1 day') and window_start >= (date_trunc('day', now()) + interval '0 day')\",\"name\":\"\",\"data_type\":\"LONG\"},\"operator\":\"GT\",\"value\":0}]}]}",
      "ruleForThor": "{\"type\":\"logical\",\"operator\":\"and\",\"dim\":null,\"values\":null,\"child_filters\":[{\"type\":\"logical\",\"operator\":\"and\",\"dim\":null,\"values\":null,\"child_filters\":[{\"type\":\"compare\",\"operator\":\"in_cohort\",\"dim\":{\"type\":\"original_column\",\"identifier\":5175,\"alias\":\"actor_user_id\"},\"values\":[1001294],\"child_filters\":null}]}]}",
      "extInfo": "{\"@type\":\"com.tantan.thor.web.model.CrowdDesc\",\"additionColumnNum\":0,\"additionColumns\":[],\"cohortIdList\":[],\"cohortIds\":\"\",\"cohorts\":[{\"actor\":{\"alias\":\"actor_user_id\",\"identifier\":5175,\"type\":\"original_column\"},\"aggregator\":{\"activityGranularity\":\"\",\"additionalProperties\":{\"@type\":\"java.util.HashMap\"},\"aggregatorTitle\":null,\"dim\":null,\"filterExpr\":null,\"func\":\"count\",\"metricSuffix\":\"\",\"percentNum\":null},\"cohortFilter\":{\"childFilters\":null,\"dim\":null,\"operator\":\"gt\",\"type\":\"compare\",\"values\":[0]},\"description\":\"\",\"filter\":{\"childFilters\":[],\"dim\":null,\"operator\":\"and\",\"type\":\"logical\",\"values\":null},\"id\":1001294,\"name\":null,\"table\":{\"alias\":\"FusionEventLog\",\"id\":10,\"name\":null,\"type\":\"Hive\"},\"timeDesc\":null,\"timeOverride\":{\"end\":null,\"endOffset\":1,\"endTimeWindow\":\"day\",\"start\":null,\"startOffset\":0,\"startTimeWindow\":\"day\",\"timeWindow\":null,\"windowMetrics\":false},\"unsaved\":false,\"username\":null}],\"columnIdList\":[],\"columnIds\":\"\",\"comment\":\"迁移测试\",\"conditions\":{\"childFilters\":[{\"childFilters\":[{\"childFilters\":null,\"dim\":{\"alias\":\"actor_user_id\",\"identifier\":5175,\"type\":\"original_column\"},\"operator\":\"in_cohort\",\"type\":\"compare\",\"values\":[1001294]}],\"dim\":null,\"operator\":\"and\",\"type\":\"logical\",\"values\":null}],\"dim\":null,\"operator\":\"and\",\"type\":\"logical\",\"values\":null},\"createTime\":null,\"creator\":null,\"crowdSize\":null,\"crowdStatus\":null,\"crowdType\":2,\"datasourceId\":1,\"experimentId\":null,\"expiredTime\":null,\"extInfo\":null,\"flinkSQLIds\":Set[1000105],\"id\":958,\"managers\":\"weiwenda\",\"name\":\"迁移测试\",\"nameSpace\":\"oms\",\"nameSpaceZh\":null,\"needApiService\":true,\"ruleForRedis\":\"{\\\"type\\\":\\\"logical\\\",\\\"operator\\\":\\\"AND\\\",\\\"filters\\\":[{\\\"type\\\":\\\"logical\\\",\\\"operator\\\":\\\"AND\\\",\\\"filters\\\":[{\\\"type\\\":\\\"compare\\\",\\\"dimension\\\":{\\\"type\\\":\\\"pg_column\\\",\\\"sql_id\\\":1000105,\\\"value_sql\\\":\\\"select coalesce(sum(agg_0), 0) from user_behaviour_1000105 where window_start < (date_trunc('day', now()) + interval '1 day') and window_start >= (date_trunc('day', now()) + interval '0 day')\\\",\\\"name\\\":\\\"\\\",\\\"data_type\\\":\\\"LONG\\\"},\\\"operator\\\":\\\"GT\\\",\\\"value\\\":0}]}]}\",\"ruleForThor\":\"{\\\"type\\\":\\\"logical\\\",\\\"operator\\\":\\\"and\\\",\\\"dim\\\":null,\\\"values\\\":null,\\\"child_filters\\\":[{\\\"type\\\":\\\"logical\\\",\\\"operator\\\":\\\"and\\\",\\\"dim\\\":null,\\\"values\\\":null,\\\"child_filters\\\":[{\\\"type\\\":\\\"compare\\\",\\\"operator\\\":\\\"in_cohort\\\",\\\"dim\\\":{\\\"type\\\":\\\"original_column\\\",\\\"identifier\\\":5175,\\\"alias\\\":\\\"actor_user_id\\\"},\\\"values\\\":[1001294],\\\"child_filters\\\":null}]}]}\",\"updateTime\":null,\"updater\":\"weiwenda6821\",\"userListTag\":null}",
      "comment": "迁移测试",
      "userListTag": null,
      "experimentId": null,
      "columnIds": "",
      "additionColumnNum": 0,
      "datasourceId": 1
    }
  ],
  "meta": {
    "code": 0,
    "message": "success",
    "version": "1.0"
  }
})

Mock.mock('/thor/table/table_fields', {
  "data": [
    {
      "id": 1092,
      "alias": "App内订单总数量[探探][后端]",
      "expression": null,
      "groupable": false,
      "aggregable": false,
      "deleted": false,
      "official": true,
      "experiment": false,
      "source_name": null,
      "field_type": "custom_metric",
      "data_type": null,
      "description": "探探App内订单总数量，event_id为order.paid表示主动购买，为order.renewed表示自动续费",
      "ck_expression": null,
      "actor_key": false,
      "time_key": false,
      "is_experiment": false,
      "category_type": 6,
      "category_order": null,
      "samples_default": false,
      "report_default": false,
      "table_id": 10
    }
  ],
  "meta": {
    "code": 0,
    "message": "success",
    "version": "1.0"
  }
})
