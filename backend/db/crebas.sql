/*==============================================================*/
/* DBMS name:      ORACLE Version 11g                           */
/* Created on:     2026/12/9 11:58:20                           */
/*==============================================================*/


alter table CHAT_MESSAGE
   drop constraint FK_CHAT_MES_RECEIVER_USER_INF;

alter table CHAT_MESSAGE
   drop constraint FK_CHAT_MES_SEND_USER_INF;

alter table CROWD_PROJECT
   drop constraint FK_CROWD_PR_INCLUDE_PROJECT_;

alter table CROWD_PROJECT
   drop constraint FK_CROWD_PR_RELEASE_USER_INF;

alter table FUNDING_CONTRACT
   drop constraint FK_FUNDING__ISSUE_CROWD_PR;

alter table FUNDING_CONTRACT
   drop constraint FK_FUNDING__SIGN_USER_INF;

drop index RECEIVER_FK;

drop index CHAT_MESSAGE_PK;

drop table CHAT_MESSAGE cascade constraints;

drop index "include_FK";

drop index "release_FK";

drop table CROWD_PROJECT cascade constraints;

drop index "sign_FK";

drop index "issue_FK";

drop table FUNDING_CONTRACT cascade constraints;

drop table OPERATION_LOG cascade constraints;

drop table PROJECT_CATEGORY cascade constraints;

drop table USER_INFO cascade constraints;

drop sequence SEQ_CATEGORY;

drop sequence SEQ_CHAT;

drop sequence SEQ_CONTRACT;

drop sequence SEQ_OPERATION_LOG;

drop sequence SEQ_PROJECT;

drop sequence SEQ_USER_INFO;

create sequence SEQ_CATEGORY;

create sequence SEQ_CHAT;

create sequence SEQ_CONTRACT;

create sequence SEQ_OPERATION_LOG;

create sequence SEQ_PROJECT;

create sequence SEQ_USER_INFO;

/*==============================================================*/
/* Table: CHAT_MESSAGE                                          */
/*==============================================================*/
create table CHAT_MESSAGE 
(
   CHAT_ID              NUMBER(10)           not null,
   SENDER_ID            NUMBER(10)           not null,
   RECEIVER_ID          NUMBER(10)           not null,
   CONTENT              VARCHAR2(2000),
   IS_READ              NUMBER(2),
   SEND_TIME            TIMESTAMP,
   constraint PK_CHAT_MESSAGE primary key (CHAT_ID)
);

/*==============================================================*/
/* Index: CHAT_MESSAGE_PK                                       */
/*==============================================================*/
create unique index CHAT_MESSAGE_PK on CHAT_MESSAGE (
   CHAT_ID ASC
);

/*==============================================================*/
/* Index: RECEIVER_FK                                           */
/*==============================================================*/
create index RECEIVER_FK on CHAT_MESSAGE (
   RECEIVER_ID ASC
);

/*==============================================================*/
/* Table: CROWD_PROJECT                                         */
/*==============================================================*/
create table CROWD_PROJECT 
(
   PROJECT_ID           NUMBER(10)           not null,
   USER_ID              NUMBER(10),
   CATEGORY_ID          NUMBER(10),
   TITLE                VARCHAR2(100),
   DESCRIPTION          CLOB,
   TARGET_AMOUNT        NUMBER(10,2),
   CURRENT_AMOUNT       NUMBER(10,2),
   LIMIT_AMOUNT         NUMBER(10,2),
   MATERIALS_URL        VARCHAR2(2000),
   STATUS               NUMBER(2),
   REJECT_REASON        VARCHAR2(500),
   DEADLINE             TIMESTAMP,
   PROJECT_CREATE_TIME  TIMESTAMP,
   PROJECT_UPDATE_TIME  TIMESTAMP,
   constraint PK_CROWD_PROJECT primary key (PROJECT_ID)
);

/*==============================================================*/
/* Index: "release_FK"                                          */
/*==============================================================*/
create index "release_FK" on CROWD_PROJECT (
   USER_ID ASC
);

/*==============================================================*/
/* Index: "include_FK"                                          */
/*==============================================================*/
create index "include_FK" on CROWD_PROJECT (
   CATEGORY_ID ASC
);

/*==============================================================*/
/* Table: FUNDING_CONTRACT                                      */
/*==============================================================*/
create table FUNDING_CONTRACT 
(
   CONTRACT_ID          NUMBER(10)           not null,
   PROJECT_ID           NUMBER(10),
   USER_ID              NUMBER(10),
   CONTRACT_NO          VARCHAR2(50)         not null,
   SUPPORT_AMOUNT       NUMBER(10,2),
   AMOUNT_UPPER         VARCHAR2(100),
   SIGN_TIME            TIMESTAMP,
   constraint PK_FUNDING_CONTRACT primary key (CONTRACT_ID)
);

/*==============================================================*/
/* Index: "issue_FK"                                            */
/*==============================================================*/
create index "issue_FK" on FUNDING_CONTRACT (
   PROJECT_ID ASC
);

/*==============================================================*/
/* Index: "sign_FK"                                             */
/*==============================================================*/
create index "sign_FK" on FUNDING_CONTRACT (
   USER_ID ASC
);

/*==============================================================*/
/* Table: OPERATION_LOG                                         */
/*==============================================================*/
create table OPERATION_LOG 
(
   LOG_ID               NUMBER               not null,
   MODULE               VARCHAR2(30),
   BEAR_ID              NUMBER,
   OPERATION_TYPR       VARCHAR2(50),
   OPERATION_RESULT     VARCHAR2(20 CHAR),
   OPTERATION_TIME      TIMESTAMP,
   constraint PK_OPERATION_LOG primary key (LOG_ID)
);

/*==============================================================*/
/* Table: PROJECT_CATEGORY                                      */
/*==============================================================*/
create table PROJECT_CATEGORY 
(
   CATEGORY_ID          NUMBER(10)           not null,
   CATEGORY_NAME        VARCHAR2(25)         not null,
   CREATE_TIME          TIMESTAMP,
   UPDATE_TIME          TIMESTAMP,
   constraint PK_PROJECT_CATEGORY primary key (CATEGORY_ID)
);

/*==============================================================*/
/* Table: USER_INFO                                             */
/*==============================================================*/
create table USER_INFO 
(
   USER_ID              NUMBER(10)           not null,
   USERNAME             VARCHAR2(50)         not null,
   PASSWORD             VARCHAR2(100),
   EMAIL                VARCHAR2(100)        not null,
   ROLE                 NUMBER(2),
   USER_CREATE_TIME     TIMESTAMP,
   USER_UPDATE_TIME     TIMESTAMP,
   constraint PK_USER_INFO primary key (USER_ID)
);

alter table CHAT_MESSAGE
   add constraint FK_CHAT_MES_RECEIVER_USER_INF foreign key (RECEIVER_ID)
      references USER_INFO (USER_ID);

alter table CHAT_MESSAGE
   add constraint FK_CHAT_MES_SEND_USER_INF foreign key (SENDER_ID)
      references USER_INFO (USER_ID);

alter table CROWD_PROJECT
   add constraint FK_CROWD_PR_INCLUDE_PROJECT_ foreign key (CATEGORY_ID)
      references PROJECT_CATEGORY (CATEGORY_ID);

alter table CROWD_PROJECT
   add constraint FK_CROWD_PR_RELEASE_USER_INF foreign key (USER_ID)
      references USER_INFO (USER_ID);

alter table FUNDING_CONTRACT
   add constraint FK_FUNDING__ISSUE_CROWD_PR foreign key (PROJECT_ID)
      references CROWD_PROJECT (PROJECT_ID);

alter table FUNDING_CONTRACT
   add constraint FK_FUNDING__SIGN_USER_INF foreign key (USER_ID)
      references USER_INFO (USER_ID);

