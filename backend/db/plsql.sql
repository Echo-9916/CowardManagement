
-- ==========================================================
-- 双创众筹管理系统 - PL/SQL 程序单元
-- 执行顺序：crebas.sql → plsql.sql → demo_projects.sql → verify.sql
-- 包含：时间戳触发器、pkg_contract、pkg_project
-- ==========================================================

/*==============================================================*/
/* Triggers: 自动维护创建时间 / 更新时间                          */
/*   INSERT 时补 CREATE_TIME；UPDATE 时刷新 UPDATE_TIME。         */
/*   显式传入的非空时间不会被覆盖。                              */
/*==============================================================*/
create or replace trigger TRG_USER_INFO_TIME
before insert or update on USER_INFO
for each row
begin
   if inserting then
      if :new.USER_CREATE_TIME is null then
         :new.USER_CREATE_TIME := systimestamp;
      end if;
      if :new.USER_UPDATE_TIME is null then
         :new.USER_UPDATE_TIME := :new.USER_CREATE_TIME;
      end if;
   else
      :new.USER_UPDATE_TIME := systimestamp;
   end if;
end;
/

create or replace trigger TRG_PROJECT_CATEGORY_TIME
before insert or update on PROJECT_CATEGORY
for each row
begin
   if inserting then
      if :new.CREATE_TIME is null then
         :new.CREATE_TIME := systimestamp;
      end if;
      if :new.UPDATE_TIME is null then
         :new.UPDATE_TIME := :new.CREATE_TIME;
      end if;
   else
      :new.UPDATE_TIME := systimestamp;
   end if;
end;
/

create or replace trigger TRG_CROWD_PROJECT_TIME
before insert or update on CROWD_PROJECT
for each row
begin
   if inserting then
      if :new.PROJECT_CREATE_TIME is null then
         :new.PROJECT_CREATE_TIME := systimestamp;
      end if;
      if :new.PROJECT_UPDATE_TIME is null then
         :new.PROJECT_UPDATE_TIME := :new.PROJECT_CREATE_TIME;
      end if;
   else
      :new.PROJECT_UPDATE_TIME := systimestamp;
   end if;
end;
/

/*==============================================================*/
/* PL/SQL: 合同签署事务                                          */
/*==============================================================*/
create or replace package pkg_contract as
   procedure sign_contract(
      p_project_id       in number,
      p_user_id          in number,
      p_contract_id      in number,
      p_contract_no      in varchar2,
      p_support_amount   in number,
      p_amount_upper     in varchar2
   );
end pkg_contract;
/

create or replace package body pkg_contract as
   procedure sign_contract(
      p_project_id       in number,
      p_user_id          in number,
      p_contract_id      in number,
      p_contract_no      in varchar2,
      p_support_amount   in number,
      p_amount_upper     in varchar2
   ) is
      v_status number;
      v_limit  number;
   begin
      select status, limit_amount
        into v_status, v_limit
        from CROWD_PROJECT
       where project_id = p_project_id
         for update;

      if v_status is null or v_status != 1 then
         raise_application_error(-20001, '项目当前不可认购');
      end if;
      if p_support_amount is null or p_support_amount <= 0 then
         raise_application_error(-20002, '认购金额必须大于 0');
      end if;
      if v_limit is not null and p_support_amount > v_limit then
         raise_application_error(-20003, '认购金额超过单人限额');
      end if;

      insert into FUNDING_CONTRACT
         (contract_id, project_id, user_id, contract_no, support_amount, amount_upper, sign_time)
      values
         (p_contract_id, p_project_id, p_user_id, p_contract_no, p_support_amount, p_amount_upper, systimestamp);

      update CROWD_PROJECT
         set current_amount = nvl(current_amount, 0) + p_support_amount
       where project_id = p_project_id;

      insert into OPERATION_LOG
         (log_id, module, bear_id, operation_typr, operation_result, opteration_time)
      values
         (seq_operation_log.nextval, '项目管理', p_project_id, '状态变更', '成功 · 新增认购合同', systimestamp);
   exception
      when no_data_found then
         raise_application_error(-20004, '项目不存在');
   end sign_contract;
end pkg_contract;
/

/*==============================================================*/
/* PL/SQL: 驳回项目重新提交                                      */
/*==============================================================*/
create or replace package pkg_project as
   procedure resubmit_project(
      p_project_id       in number,
      p_user_id          in number,
      p_title            in varchar2,
      p_category_id      in number,
      p_description      in varchar2,
      p_target_amount    in number,
      p_limit_amount     in number,
      p_deadline         in timestamp,
      p_materials_url    in varchar2
   );
end pkg_project;
/

create or replace package body pkg_project as
   procedure resubmit_project(
      p_project_id       in number,
      p_user_id          in number,
      p_title            in varchar2,
      p_category_id      in number,
      p_description      in varchar2,
      p_target_amount    in number,
      p_limit_amount     in number,
      p_deadline         in timestamp,
      p_materials_url    in varchar2
   ) is
      v_user_id number;
      v_status  number;
   begin
      select user_id, status
        into v_user_id, v_status
        from CROWD_PROJECT
       where project_id = p_project_id
         for update;

      if v_user_id != p_user_id then
         raise_application_error(-20011, '无权修改该项目');
      end if;
      if v_status != 4 then
         raise_application_error(-20012, '只有已驳回的项目可以重新提交');
      end if;

      update CROWD_PROJECT
         set title = nvl(p_title, title),
             category_id = nvl(p_category_id, category_id),
             description = nvl(p_description, description),
             target_amount = nvl(p_target_amount, target_amount),
             limit_amount = nvl(p_limit_amount, limit_amount),
             deadline = nvl(p_deadline, deadline),
             materials_url = nvl(p_materials_url, materials_url),
             status = 0,
             reject_reason = null,
             project_update_time = systimestamp
       where project_id = p_project_id;

      insert into OPERATION_LOG
         (log_id, module, bear_id, operation_typr, operation_result, opteration_time)
      values
         (seq_operation_log.nextval, '项目审核', p_project_id, '状态变更', '成功 · 重新提交', systimestamp);
   exception
      when no_data_found then
         raise_application_error(-20013, '项目不存在');
   end resubmit_project;
end pkg_project;
/

/*==============================================================*/
/* PL/SQL: 管理员审核项目                                        */
/*==============================================================*/
create or replace package pkg_admin_project as
   procedure audit_project(
      p_project_id in number,
      p_action     in varchar2,
      p_reason     in varchar2
   );
end pkg_admin_project;
/

create or replace package body pkg_admin_project as
   procedure audit_project(
      p_project_id in number,
      p_action     in varchar2,
      p_reason     in varchar2
   ) is
      v_status number;
      v_reason varchar2(500);
   begin
      select status
        into v_status
        from CROWD_PROJECT
       where project_id = p_project_id
         for update;

      if v_status != 0 then
         raise_application_error(-20101, '该项目当前状态不可审核');
      end if;

      if p_action = 'APPROVE' then
         update CROWD_PROJECT
            set status = 1,
                reject_reason = null,
                project_update_time = systimestamp
          where project_id = p_project_id;

         insert into OPERATION_LOG
            (log_id, module, bear_id, operation_typr, operation_result, opteration_time)
         values
            (seq_operation_log.nextval, '项目审核', p_project_id, '审核通过', '成功 · 转入众筹中', systimestamp);
      elsif p_action = 'REJECT' then
         v_reason := trim(p_reason);
         if v_reason is null then
            raise_application_error(-20102, '驳回原因不能为空');
         end if;

         update CROWD_PROJECT
            set status = 4,
                reject_reason = v_reason,
                project_update_time = systimestamp
          where project_id = p_project_id;

         insert into OPERATION_LOG
            (log_id, module, bear_id, operation_typr, operation_result, opteration_time)
         values
            (seq_operation_log.nextval, '项目审核', p_project_id, '审核驳回',
             '失败 · ' || substr(v_reason, 1, 12), systimestamp);
      else
         raise_application_error(-20103, '审核动作不合法');
      end if;
   exception
      when no_data_found then
         raise_application_error(-20104, '项目不存在');
   end audit_project;
end pkg_admin_project;
/

