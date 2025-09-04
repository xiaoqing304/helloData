import { Component, HostBinding, OnInit } from '@angular/core';
import {
  CrowdService
} from "src/app/core/services/crowd.service";
import {userIdModel} from '../../../interface/crowd';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';
import {environment} from 'src/environments/environment';
import { Router } from '@angular/router';
import { DeviceService } from 'src/app/core/services/device.service';

@Component({
  selector: 'app-crowd-user-check',
  templateUrl: './crowd-user-check.component.html',
  styleUrls: ['./crowd-user-check.component.less']
})


export class CrowdUserCheckComponent implements OnInit {
  loading = false;
  projectId: number
  page_num = 1;
  page_size = 10
  total  = 0
  crowd_id = ''
  idList = []
  userIdList :userIdModel[] = []
  timestamp = Date.now().toString()
  columns = []
  columnsValues = []
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  constructor(
    private crowdService: CrowdService,
    private tsr: TrackServerReqService,
    private router: Router,
    private deviceService:DeviceService
  ) { }

  get currentAppSchema(){
    return this.tsr.currentApp.projectScheme;
  }
  ngOnInit(): void {
    this.tsr.appChange.subscribe(v=>{
      console.log(v);
      this.getUserCheckList()
    })

  }

  getUserCheckList(){
    this.loading = true;
    this.userIdList =[]
    this.crowdService.getCrowdListCache().subscribe(list => {
      this.idList = list.map(item=>({id:item.id.toString(),name:item.name,label:`${item.name}【${item.id}】`,status:item.status,owner:item.owner})).filter(item=>item.status === 'available')
      let myList = this.idList.filter(item=>item.owner === localStorage.getItem('webauth_user'))
      let crowd_id = myList?.length ? myList[0].id.toString() :this.idList[0]?.id.toString()
      this.crowd_id = crowd_id
      
      if (!this.idList.length) {
        this.loading = false
        return
      }
      this.crowdService.getCrowdUserList(crowd_id,0,10,this.timestamp).subscribe(v=>{
        if (!v) {
          this.loading = false
          return 
        }
        this.page_num = 1
        this.columns = Object.values(v?.columns)
        this.columnsValues = Object.keys(v?.columns)
        this.total = v?.meta.totalSize
        this.userIdList = v?.users  
        this.loading = false;
      },
      e=>{
        this.loading = false
      })
    });
    
  }

  clickFn(page_num=this.page_num,page_size=this.page_size,flag='change'){
    if (flag === 'change') {
      page_num = 0
      this.page_num = 1
    }
    this.loading = true;
    this.crowdService.getCrowdUserList(this.crowd_id,page_num,page_size,this.timestamp).subscribe(v=>{
      this.columns = Object.values(v.columns)
      this.columnsValues = Object.keys(v.columns)
      this.total = v.meta.totalSize
      this.userIdList = v.users
      this.loading = false;
    },
    e=>{
      this.loading = false
    })
  }

  downLoad(crowd_id:String=this.crowd_id,timestamp:String | Number = this.timestamp){
    let token = localStorage.getItem('token')
    let url =`${environment.BE_URL}/javapoints/thor/thor/crowd/download_user_list?crowd_id=${crowd_id}&timestamp=${timestamp}&point-aegis-token=${token}`
    window.open(url)
  }

  pageIndexChange(page:number,) {
    this.page_num = page
    this.clickFn(page-1,this.page_size,'')
  }

  pageSizeChange(size){
    this.page_size = size
    this.clickFn(this.page_num,size,'')
  }

  gotoEventFlow(id){
    setTimeout(() => {
      this.router.navigate(["/crowd/event-flow"], {
        queryParams: {project:this.currentAppSchema,user_id:id}
      });
    })
    
  }

}
