/* Chạy nếu bạn ĐÃ có database từ bản trước. Chạy nhiều lần không lỗi. */
USE TaskFlowDB;
GO
IF COL_LENGTH('Users','AvatarFile') IS NULL ALTER TABLE Users ADD AvatarFile NVARCHAR(100) NULL;
IF COL_LENGTH('Users','MustChangePassword') IS NULL ALTER TABLE Users ADD MustChangePassword BIT NOT NULL CONSTRAINT DF_Users_MustChange DEFAULT 0;
IF COL_LENGTH('Users','FailedLogins') IS NULL ALTER TABLE Users ADD FailedLogins INT NOT NULL CONSTRAINT DF_Users_Failed DEFAULT 0;
IF COL_LENGTH('Users','LockedUntil') IS NULL ALTER TABLE Users ADD LockedUntil DATETIME2 NULL;
IF COL_LENGTH('Projects','IsArchived') IS NULL ALTER TABLE Projects ADD IsArchived BIT NOT NULL CONSTRAINT DF_Projects_Archived DEFAULT 0;
GO
IF OBJECT_ID('TimeEntries') IS NULL
BEGIN
    CREATE TABLE TimeEntries (
        Id        INT IDENTITY(1,1) CONSTRAINT PK_TimeEntries PRIMARY KEY,
        TaskId    INT NOT NULL CONSTRAINT FK_Time_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
        UserId    INT NOT NULL CONSTRAINT FK_Time_User REFERENCES Users(Id),
        StartedAt DATETIME2 NOT NULL CONSTRAINT DF_Time_Started DEFAULT SYSDATETIME(),
        EndedAt   DATETIME2 NULL,
        CONSTRAINT CK_Time_Range CHECK (EndedAt IS NULL OR EndedAt >= StartedAt)
    );
    CREATE INDEX IX_Time_Task ON TimeEntries(TaskId) INCLUDE (UserId, StartedAt, EndedAt);
    CREATE INDEX IX_Time_UserOpen ON TimeEntries(UserId) WHERE EndedAt IS NULL;
END
GO
IF OBJECT_ID('AuditLogs') IS NULL
BEGIN
    CREATE TABLE AuditLogs (
        Id        BIGINT IDENTITY(1,1) CONSTRAINT PK_AuditLogs PRIMARY KEY,
        UserId    INT NULL CONSTRAINT FK_Audit_User REFERENCES Users(Id),
        Action    NVARCHAR(40)  NOT NULL,
        Detail    NVARCHAR(500) NOT NULL,
        Ip        NVARCHAR(45)  NULL,
        CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Audit_Created DEFAULT SYSDATETIME()
    );
    CREATE INDEX IX_Audit_Created ON AuditLogs(CreatedAt DESC) INCLUDE (Action);
END
GO
