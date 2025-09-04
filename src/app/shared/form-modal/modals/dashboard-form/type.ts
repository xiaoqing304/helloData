export enum DashboardPermission {
  deny = 'deny' , //全员不可见	-
  guest = 'guest' ,//全员可见
  developer = 'developer' , // 全员可编辑
  maintainer = 'maintainer' // 管理
}

export const PermissionName = {
  deny: '不可见',
  guest: '可见',
  developer: '可编辑',
  maintainer: '管理员',
}

export interface StaffPermission {
  username: string;
  priv_type: DashboardPermission;
  expire_time: Date;
  user_info?: SearchStaff;
}

export interface SearchStaff {
  corp?: string;
  department_id?: number // 部门
  ext_info?: string
  ldap_name: string // 拼音
  email: string // 拼音
  maintainer?: boolean
  name: string // 中文名
  username?: null
}

export interface MemberStaff {
  "ldap_name": string // 拼音
  "name": string // 中文名
  "role": string
  "corp": string // 公司
  "ssoAccount": string // 域账号
  "email": string // 邮箱
}
