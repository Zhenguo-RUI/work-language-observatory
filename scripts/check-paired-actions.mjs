import assert from "node:assert/strict";
import {pairedActionConflict} from "../lib/paired-actions.ts";

let blocked=0,accepted=0;
function check(expected,raw,...claims){
  for(const sentence of claims){
    assert.equal(pairedActionConflict(raw,sentence),expected,raw+" → "+sentence);
    if(expected)blocked++;else accepted++;
  }
}
const hold="发现异常件，放到隔离区并通知主管。";
const stop="设备异响时，暂停设备并通知班长。";
const log="If a label is torn or missing, record the discrepancy and notify the shift lead.";
check(true,hold,"先报告或放到待处理区。","把异常件移入隔离区，或者直接上报主管。",
  "Report it or move it to the holding area.","Either set it aside or tell your supervisor.");
check(true,stop,"停机或者报告。","通知班长或暂停设备。","Stop or notify.","Stop the machine or report the fault.");
check(true,log,"Log the discrepancy or notify the supervisor.","先通知组长，或登记该事项。");
check(true,"如有污损或短少，先拍照，再向店长汇报。","Take photos or inform the manager.");
check(true,"Stop the line and alert the foreman or the technician.","先汇报，或立即停线。");
check(true,"发现破损后将包裹单独存放，并向主管报告。","Quarantine the parcel or report it.");
check(true,"If the unit overheats, shut down the machine, then inform the lead.","停机或通知组长。");
check(true,"出现异响应停机并报班长，未经确认不得复机。","Stop the machine or call the supervisor.");
check(true,"破包或渗漏时，移至待处理区并告知主管，不得自行拆封。","隔离或是上报。");

check(false,hold,hold,"隔离并报告。","破损或过期时，隔离并报告。","隔离包裹或箱子并通知主管。",
  "隔离并通知主管或班长。","通知主管或隔离区负责人。","通知主管或隔离专员。","转移到工作台或通知班长。",
  "Notify the supervisor or quarantine officer.",
  "先报告或停机。","先上报或通知主管。","Report a damaged or missing item.",
  "Isolate the parcel and inform the supervisor or manager.","Report it or move it to storage.");
check(false,stop,"停机并报告。","停机并通知班长或停机维护组。","停机或报告吗？","不能把要求概括成停机或报告。","停机或报告的说法有误。",
  "建议练习停机或者报告。","查看停机记录或报告。","Do not stop or notify.","Stop or notify?",
  "I recommend you stop or notify.","Stopping and reporting are both required.","Check the report or stop button.",
  "如果停机或报告发生延误，追查原因。","If asked to stop or report, ask for instructions.",
  "停机或通知班长不符合要求。","先停机或先报告取决于现场，但两件事都要做。",
  "Stop or notify first, both steps are required.");
check(false,"停机或报告。","停机或者通知班长。");
check(false,"停机。另有情况须通知班长。","停机或报告。");
check(false,"停机\n并通知班长。","停机或报告。");
check(false,"建议停机并通知班长。","停机或报告。");
check(false,"严禁停机并上报。","停机或报告。");
check(false,"可先停机并通知班长。","停机或报告。");
check(false,"Stop the line or notify a supervisor.","停机或通知班长。");
check(false,"You may stop and notify the supervisor.","停机或通知班长。");
check(false,"Do not stop and notify the supervisor.","停机或通知班长。");
check(false,"故障时停机并通知主管。演练时停机或报告均可。","演练时先报告或停机。");
check(false,"记录停机时间并通知主管。","停机或报告。");
console.log(JSON.stringify({blocked,accepted,paidCalls:0}));
