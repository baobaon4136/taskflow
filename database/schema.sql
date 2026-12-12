/* ============================================================
   TaskFlow - Hệ thống Quản lý Công việc & Dự án
   CSDL: Microsoft SQL Server 2017+ (cần STRING_AGG, STRING_SPLIT)
   Chạy toàn bộ file này trong SSMS / Azure Data Studio
   ============================================================ */
IF DB_ID(N'TaskFlowDB') IS NULL CREATE DATABASE TaskFlowDB;
GO
USE TaskFlowDB;
GO

CREATE TABLE Users (
    Id           INT IDENTITY(1,1) CONSTRAINT PK_Users PRIMARY KEY,
    FullName     NVARCHAR(100) NOT NULL,
    Email        NVARCHAR(150) NOT NULL CONSTRAINT UQ_Users_Email UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    SystemRole   NVARCHAR(10)  NOT NULL CONSTRAINT DF_Users_Role DEFAULT N'User'
                 CONSTRAINT CK_Users_Role CHECK (SystemRole IN (N'Admin', N'User')),
    IsActive     BIT           NOT NULL CONSTRAINT DF_Users_Active DEFAULT 1,
    AvatarFile   NVARCHAR(100) NULL,                                       -- tên tệp ảnh đại diện trong uploads/avatars
    MustChangePassword BIT     NOT NULL CONSTRAINT DF_Users_MustChange DEFAULT 0,  -- bắt đổi mật khẩu sau khi Admin đặt lại
    FailedLogins INT           NOT NULL CONSTRAINT DF_Users_Failed DEFAULT 0,       -- số lần đăng nhập sai liên tiếp
    LockedUntil  DATETIME2     NULL,                                       -- khoá tạm đến thời điểm này
    CreatedAt    DATETIME2     NOT NULL CONSTRAINT DF_Users_Created DEFAULT SYSDATETIME()
);

CREATE TABLE Workspaces (
    Id        INT IDENTITY(1,1) CONSTRAINT PK_Workspaces PRIMARY KEY,
    Name      NVARCHAR(100) NOT NULL,
    OwnerId   INT NOT NULL CONSTRAINT FK_Workspaces_Owner REFERENCES Users(Id),
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Workspaces_Created DEFAULT SYSDATETIME()
);

CREATE TABLE Projects (
    Id          INT IDENTITY(1,1) CONSTRAINT PK_Projects PRIMARY KEY,
    WorkspaceId INT NOT NULL CONSTRAINT FK_Projects_Workspace REFERENCES Workspaces(Id),
    Name        NVARCHAR(150) NOT NULL,
    Description NVARCHAR(1000) NULL,
    IsArchived  BIT NOT NULL CONSTRAINT DF_Projects_Archived DEFAULT 0,   -- lưu trữ: chỉ đọc
    CreatedBy   INT NOT NULL CONSTRAINT FK_Projects_Creator REFERENCES Users(Id),
    CreatedAt   DATETIME2 NOT NULL CONSTRAINT DF_Projects_Created DEFAULT SYSDATETIME()
);

/* Quan hệ N:M  Users <-> Projects (một người tham gia nhiều dự án) */
CREATE TABLE ProjectMembers (
    ProjectId INT NOT NULL CONSTRAINT FK_PM_Project REFERENCES Projects(Id) ON DELETE CASCADE,
    UserId    INT NOT NULL CONSTRAINT FK_PM_User REFERENCES Users(Id),
    Role      NVARCHAR(10) NOT NULL CONSTRAINT CK_PM_Role CHECK (Role IN (N'Manager', N'Member')),
    JoinedAt  DATETIME2 NOT NULL CONSTRAINT DF_PM_Joined DEFAULT SYSDATETIME(),
    IsPinned  BIT NOT NULL CONSTRAINT DF_PM_Pinned DEFAULT 0,          -- dự án được người này ghim yêu thích
    CONSTRAINT PK_ProjectMembers PRIMARY KEY (ProjectId, UserId)
);

CREATE TABLE Tasks (
    Id          INT IDENTITY(1,1) CONSTRAINT PK_Tasks PRIMARY KEY,
    ProjectId   INT NOT NULL CONSTRAINT FK_Tasks_Project REFERENCES Projects(Id) ON DELETE CASCADE,
    Title       NVARCHAR(200) NOT NULL,
    Description NVARCHAR(MAX) NULL,
    Priority    NVARCHAR(10) NOT NULL CONSTRAINT DF_Tasks_Priority DEFAULT N'Medium'
                CONSTRAINT CK_Tasks_Priority CHECK (Priority IN (N'Low', N'Medium', N'High')),
    Status      NVARCHAR(15) NOT NULL CONSTRAINT DF_Tasks_Status DEFAULT N'To Do'
                CONSTRAINT CK_Tasks_Status CHECK (Status IN (N'To Do', N'In Progress', N'In Review', N'Done')),
    StartDate   DATE NULL,
    DueDate     DATE NULL,
    Position    INT NOT NULL CONSTRAINT DF_Tasks_Position DEFAULT 0,   -- thứ tự thẻ trong cột Kanban
    CompletedAt DATETIME2 NULL,                                         -- thời điểm chuyển sang Done (burndown)
    CreatedBy   INT NOT NULL CONSTRAINT FK_Tasks_Creator REFERENCES Users(Id),
    CreatedAt   DATETIME2 NOT NULL CONSTRAINT DF_Tasks_Created DEFAULT SYSDATETIME(),
    UpdatedAt   DATETIME2 NOT NULL CONSTRAINT DF_Tasks_Updated DEFAULT SYSDATETIME(),
    CONSTRAINT CK_Tasks_Dates CHECK (StartDate IS NULL OR DueDate IS NULL OR DueDate >= StartDate)
);

/* Quan hệ N:M  Users <-> Tasks (một task có nhiều người thực hiện) */
CREATE TABLE TaskAssignees (
    TaskId INT NOT NULL CONSTRAINT FK_TA_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
    UserId INT NOT NULL CONSTRAINT FK_TA_User REFERENCES Users(Id),
    CONSTRAINT PK_TaskAssignees PRIMARY KEY (TaskId, UserId)
);

CREATE TABLE Comments (
    Id        INT IDENTITY(1,1) CONSTRAINT PK_Comments PRIMARY KEY,
    TaskId    INT NOT NULL CONSTRAINT FK_Comments_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
    UserId    INT NOT NULL CONSTRAINT FK_Comments_User REFERENCES Users(Id),
    Content   NVARCHAR(2000) NOT NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Comments_Created DEFAULT SYSDATETIME(),
    EditedAt  DATETIME2 NULL                       -- thời điểm sửa gần nhất (NULL = chưa sửa)
);

CREATE TABLE Attachments (
    Id         INT IDENTITY(1,1) CONSTRAINT PK_Attachments PRIMARY KEY,
    TaskId     INT NOT NULL CONSTRAINT FK_Att_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
    UserId     INT NOT NULL CONSTRAINT FK_Att_User REFERENCES Users(Id),
    FileName   NVARCHAR(255) NOT NULL,
    StoredName NVARCHAR(100) NOT NULL,
    SizeBytes  BIGINT NOT NULL,
    UploadedAt DATETIME2 NOT NULL CONSTRAINT DF_Att_Uploaded DEFAULT SYSDATETIME()
);

CREATE TABLE Subtasks (
    Id        INT IDENTITY(1,1) CONSTRAINT PK_Subtasks PRIMARY KEY,
    TaskId    INT NOT NULL CONSTRAINT FK_Subtasks_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
    Title     NVARCHAR(200) NOT NULL,
    IsDone    BIT NOT NULL CONSTRAINT DF_Subtasks_Done DEFAULT 0,
    Position  INT NOT NULL CONSTRAINT DF_Subtasks_Pos DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Subtasks_Created DEFAULT SYSDATETIME()
);

CREATE TABLE Labels (
    Id        INT IDENTITY(1,1) CONSTRAINT PK_Labels PRIMARY KEY,
    ProjectId INT NOT NULL CONSTRAINT FK_Labels_Project REFERENCES Projects(Id) ON DELETE CASCADE,
    Name      NVARCHAR(40) NOT NULL,
    Color     NVARCHAR(7)  NOT NULL,           -- dạng #RRGGBB
    CONSTRAINT UQ_Labels_Name UNIQUE (ProjectId, Name)
);

/* Quan hệ N:M Tasks <-> Labels. LabelId để NO ACTION vì Labels và Tasks cùng cascade từ Projects
   (SQL Server không cho 2 đường cascade); khi xoá nhãn/dự án, ứng dụng xoá TaskLabels trước. */
CREATE TABLE TaskLabels (
    TaskId  INT NOT NULL CONSTRAINT FK_TL_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
    LabelId INT NOT NULL CONSTRAINT FK_TL_Label REFERENCES Labels(Id),
    CONSTRAINT PK_TaskLabels PRIMARY KEY (TaskId, LabelId)
);

CREATE TABLE TimeEntries (
    Id        INT IDENTITY(1,1) CONSTRAINT PK_TimeEntries PRIMARY KEY,
    TaskId    INT NOT NULL CONSTRAINT FK_Time_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
    UserId    INT NOT NULL CONSTRAINT FK_Time_User REFERENCES Users(Id),
    StartedAt DATETIME2 NOT NULL CONSTRAINT DF_Time_Started DEFAULT SYSDATETIME(),
    EndedAt   DATETIME2 NULL,                    -- NULL = đồng hồ đang chạy
    CONSTRAINT CK_Time_Range CHECK (EndedAt IS NULL OR EndedAt >= StartedAt)
);

CREATE TABLE AuditLogs (
    Id        BIGINT IDENTITY(1,1) CONSTRAINT PK_AuditLogs PRIMARY KEY,
    UserId    INT NULL CONSTRAINT FK_Audit_User REFERENCES Users(Id),   -- NULL khi chưa xác định được người dùng
    Action    NVARCHAR(40)  NOT NULL,
    Detail    NVARCHAR(500) NOT NULL,
    Ip        NVARCHAR(45)  NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Audit_Created DEFAULT SYSDATETIME()
);

/* Phụ thuộc giữa các task: TaskId chỉ làm xong được khi DependsOnId đã Done.
   DependsOnId để NO ACTION (SQL Server không cho 2 đường cascade cùng về Tasks); ứng dụng xoá trước khi xoá task. */
CREATE TABLE TaskDependencies (
    TaskId      INT NOT NULL CONSTRAINT FK_TD_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
    DependsOnId INT NOT NULL CONSTRAINT FK_TD_DependsOn REFERENCES Tasks(Id),
    CONSTRAINT PK_TaskDependencies PRIMARY KEY (TaskId, DependsOnId),
    CONSTRAINT CK_TD_NotSelf CHECK (TaskId <> DependsOnId)
);

CREATE TABLE Notifications (
    Id        INT IDENTITY(1,1) CONSTRAINT PK_Notifications PRIMARY KEY,
    UserId    INT NOT NULL CONSTRAINT FK_Notif_User REFERENCES Users(Id),
    TaskId    INT NULL CONSTRAINT FK_Notif_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
    Message   NVARCHAR(300) NOT NULL,
    IsRead    BIT NOT NULL CONSTRAINT DF_Notif_Read DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Notif_Created DEFAULT SYSDATETIME()
);

CREATE TABLE ActivityLogs (
    Id        BIGINT IDENTITY(1,1) CONSTRAINT PK_ActivityLogs PRIMARY KEY,
    TaskId    INT NOT NULL CONSTRAINT FK_Log_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
    UserId    INT NOT NULL CONSTRAINT FK_Log_User REFERENCES Users(Id),
    Action    NVARCHAR(30) NOT NULL,
    Detail    NVARCHAR(500) NOT NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Log_Created DEFAULT SYSDATETIME()
);
GO

/* ---------- Chỉ mục phục vụ truy vấn nóng ---------- */
CREATE INDEX IX_PM_User            ON ProjectMembers(UserId) INCLUDE (Role, IsPinned);
CREATE INDEX IX_Tasks_Project      ON Tasks(ProjectId, Status, Position) INCLUDE (Priority, DueDate);
CREATE INDEX IX_Tasks_Due          ON Tasks(DueDate) WHERE Status <> N'Done';
CREATE INDEX IX_TA_User            ON TaskAssignees(UserId);
CREATE INDEX IX_Comments_Task      ON Comments(TaskId, CreatedAt);
CREATE INDEX IX_Attachments_Task   ON Attachments(TaskId);
CREATE INDEX IX_Subtasks_Task       ON Subtasks(TaskId, Position);
CREATE INDEX IX_TaskLabels_Label   ON TaskLabels(LabelId);
CREATE INDEX IX_Time_Task            ON TimeEntries(TaskId) INCLUDE (UserId, StartedAt, EndedAt);
CREATE INDEX IX_Time_UserOpen        ON TimeEntries(UserId) WHERE EndedAt IS NULL;
CREATE INDEX IX_Audit_Created        ON AuditLogs(CreatedAt DESC) INCLUDE (Action);
CREATE INDEX IX_TD_DependsOn        ON TaskDependencies(DependsOnId);
CREATE INDEX IX_Notif_User         ON Notifications(UserId, IsRead, CreatedAt DESC);
CREATE INDEX IX_Activity_Task      ON ActivityLogs(TaskId, CreatedAt DESC);
GO
