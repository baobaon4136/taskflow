/* Chạy file này nếu bạn ĐÃ có database từ bản trước (chưa có Subtasks / Labels / TaskLabels).
   Chạy nhiều lần không gây lỗi. */
USE TaskFlowDB;
GO
IF OBJECT_ID('Subtasks') IS NULL
BEGIN
    CREATE TABLE Subtasks (
        Id        INT IDENTITY(1,1) CONSTRAINT PK_Subtasks PRIMARY KEY,
        TaskId    INT NOT NULL CONSTRAINT FK_Subtasks_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
        Title     NVARCHAR(200) NOT NULL,
        IsDone    BIT NOT NULL CONSTRAINT DF_Subtasks_Done DEFAULT 0,
        Position  INT NOT NULL CONSTRAINT DF_Subtasks_Pos DEFAULT 0,
        CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Subtasks_Created DEFAULT SYSDATETIME()
    );
    CREATE INDEX IX_Subtasks_Task ON Subtasks(TaskId, Position);
END
GO
IF OBJECT_ID('Labels') IS NULL
BEGIN
    CREATE TABLE Labels (
        Id        INT IDENTITY(1,1) CONSTRAINT PK_Labels PRIMARY KEY,
        ProjectId INT NOT NULL CONSTRAINT FK_Labels_Project REFERENCES Projects(Id) ON DELETE CASCADE,
        Name      NVARCHAR(40) NOT NULL,
        Color     NVARCHAR(7)  NOT NULL,
        CONSTRAINT UQ_Labels_Name UNIQUE (ProjectId, Name)
    );
END
GO
IF OBJECT_ID('TaskLabels') IS NULL
BEGIN
    CREATE TABLE TaskLabels (
        TaskId  INT NOT NULL CONSTRAINT FK_TL_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
        LabelId INT NOT NULL CONSTRAINT FK_TL_Label REFERENCES Labels(Id),
        CONSTRAINT PK_TaskLabels PRIMARY KEY (TaskId, LabelId)
    );
    CREATE INDEX IX_TaskLabels_Label ON TaskLabels(LabelId);
END
GO
