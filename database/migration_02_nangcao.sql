/* Chạy file này NẾU BẠN ĐÃ chạy schema.sql bản cũ (chưa có Position / Notifications).
   Có thể chạy nhiều lần, không gây lỗi. */
USE TaskFlowDB;
GO
IF COL_LENGTH('Tasks', 'Position') IS NULL
    ALTER TABLE Tasks ADD Position INT NOT NULL CONSTRAINT DF_Tasks_Position DEFAULT 0;
IF COL_LENGTH('Tasks', 'CompletedAt') IS NULL
    ALTER TABLE Tasks ADD CompletedAt DATETIME2 NULL;
GO
IF OBJECT_ID('Notifications') IS NULL
BEGIN
    CREATE TABLE Notifications (
        Id        INT IDENTITY(1,1) CONSTRAINT PK_Notifications PRIMARY KEY,
        UserId    INT NOT NULL CONSTRAINT FK_Notif_User REFERENCES Users(Id),
        TaskId    INT NULL CONSTRAINT FK_Notif_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
        Message   NVARCHAR(300) NOT NULL,
        IsRead    BIT NOT NULL CONSTRAINT DF_Notif_Read DEFAULT 0,
        CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Notif_Created DEFAULT SYSDATETIME()
    );
    CREATE INDEX IX_Notif_User ON Notifications(UserId, IsRead, CreatedAt DESC);
END
GO
IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Tasks_Project' AND object_id = OBJECT_ID('Tasks'))
    DROP INDEX IX_Tasks_Project ON Tasks;
CREATE INDEX IX_Tasks_Project ON Tasks(ProjectId, Status, Position) INCLUDE (Priority, DueDate);
GO
/* Task đã Done từ trước: gán CompletedAt để biểu đồ burndown có dữ liệu */
UPDATE Tasks SET CompletedAt = UpdatedAt WHERE Status = N'Done' AND CompletedAt IS NULL;
GO
