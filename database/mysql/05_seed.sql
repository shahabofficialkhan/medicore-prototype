-- Synthetic fixtures only. Stable IDs and historical dates. The open clinic is tomorrow UTC.
-- No sign-in secret. The reserved binary sentinel must always fail password verification.
SET NAMES utf8mb4 COLLATE utf8mb4_0900_bin;
SET time_zone='+00:00';
START TRANSACTION;
INSERT INTO PERSON (PERSON_CODE,GIVEN_NAME,FAMILY_NAME,CONTACT_EMAIL) VALUES
 ('P01','Sana','Example','sana@example.test'),('P02','Rayan','Example','rayan@example.test'),
 ('P03','Iram','Demo',NULL),('D01','Saad','Example',NULL),('D02','Amina','Demo',NULL),
 ('A01','Noor','Example',NULL),('R01','Hadi','Demo',NULL);
INSERT INTO ACCOUNT VALUES
 ('AC1','Sana.demo',X'00','PATIENT','ACTIVE','P01'),
 ('AC2','sana.demo',X'00','PATIENT','ACTIVE','P02'),
 ('AC3','saad@example.test',X'00','PROFESSIONAL','ACTIVE','D01'),
 ('AC4','amina@example.test',X'00','PROFESSIONAL','ACTIVE','D02'),
 ('AC5','admin.demo',X'00','STAFF','ACTIVE','A01'),
 ('AC6','desk.demo',X'00','STAFF','ACTIVE','R01');
INSERT INTO PATIENT VALUES ('P01','1991-04-12',NULL),('P02','1990-08-10',NULL),('P03','2018-01-01',NULL);
INSERT INTO `GRANT` VALUES ('G01','Guardian','Fictional verified guardian','2024-01-01',1,0,0,'2024-01-01',NULL,'P01','P03');
INSERT INTO HEALTH_ITEM VALUES ('I01','Note','Fictional intake example','2025-01-01','Self','UNVERIFIED','P01','P01');
INSERT INTO DOCTOR VALUES
 ('D01','Dr Saad Example','Demo clinician','00000001','saad@example.test'),
 ('D02','Dr Amina Demo','Demo clinician','00000002','amina@example.test');
INSERT INTO SPECIALTY VALUES ('SP1','General medicine'),('SP2','ENT');
INSERT INTO DOCTOR_SPECIALTY VALUES ('D01','SP1'),('D01','SP2'),('D02','SP1');
INSERT INTO DOCTOR_QUALIFICATION VALUES ('D01','Demo qualification'),('D02','Demo qualification');
INSERT INTO PRACTICE VALUES ('PR1','Example Clinic','1 Example Lane','Lahore',NULL,'D01'),
 ('PR2','Demo Practice','2 Example Lane','Lahore',NULL,'D02');
INSERT INTO HOSPITAL VALUES ('H01','Demo Community Hospital','info@example.test','desk@example.test','00000003',
 '1 Fictional Road','Lahore','00000','Demo registration','ACTIVE');
INSERT INTO HOSPITAL_PREFERENCE VALUES ('H01','PKT');
INSERT INTO HOSPITAL_SETTING_HISTORY VALUES ('SET1','H01','PKT','A01','2024-02-01');
INSERT INTO BRANCH VALUES
 ('B01','Main campus','1 Fictional Road','Lahore','00000','main@example.test','00000004','ACTIVE','H01'),
 ('B02','East campus','2 Fictional Road','Lahore','00000','east@example.test','00000005','ACTIVE','H01');
INSERT INTO DEPARTMENT VALUES ('DEP1','Outpatients',NULL,'ACTIVE','H01');
INSERT INTO UNIT VALUES ('U1','ACTIVE','DEP1','B01'),('U2','ACTIVE','DEP1','B02');
INSERT INTO STAFF VALUES ('A01','ST-001','00000006','admin@example.test'),('R01','ST-002','00000007','desk@example.test');
INSERT INTO STAFF_DUTY VALUES ('DU1','ADMINISTRATOR','2024-01-01',NULL,'H01','A01',NULL),
 ('DU2','RECEPTIONIST','2024-01-01',NULL,'H01','R01','B01');
INSERT INTO DUTY_PERMISSION VALUES ('DU1','IPD'),('DU1','CHECK_IN'),('DU1','REVIEW'),('DU2','CHECK_IN'),('DU2','IPD');
INSERT INTO AFFILIATION VALUES ('AF1','PERMANENT','2024-01-05','APPROVED','2024-02-01',NULL,'D01','H01','A01');
INSERT INTO AFFILIATION_REVIEW VALUES ('REV1','AF1','APPROVED','A01','2024-01-08',NULL);
INSERT INTO PLACEMENT VALUES ('PL1','2024-02-01',NULL,'AF1','U1');
INSERT INTO REGISTRATION VALUES ('REG1','0001','2025-02-01','P01','H01');
SET @day=COALESCE(@demo_day,UTC_DATE()+INTERVAL 1 DAY);
INSERT INTO `SESSION` VALUES
 ('PAST','2025-05-12 04:00:00','2025-05-12 06:00:00','IN_PERSON',1800000000,'D01',NULL,'PL1'),
 ('REMOTE','2025-05-13 04:00:00','2025-05-13 05:00:00','ONLINE',1800000000,'D02','PR2',NULL),
 ('CAMPUS',TIMESTAMP(@day,'04:00:00'),TIMESTAMP(@day,'07:00:00'),'IN_PERSON',1800000000,'D01',NULL,'PL1'),
 ('CLINIC',TIMESTAMP(@day,'09:00:00'),TIMESTAMP(@day,'11:00:00'),'IN_PERSON',1800000000,'D01','PR1',NULL),
 ('DRAFT',TIMESTAMP(@day,'10:00:00'),TIMESTAMP(@day,'12:00:00'),'ONLINE',1800000000,'D02','PR2',NULL);
INSERT INTO SLOT VALUES
 ('OLD1','2025-05-12 04:00:00','2025-05-12 04:30:00','PAST'),
 ('OLD2','2025-05-12 04:30:00','2025-05-12 05:00:00','PAST'),
 ('OLD3','2025-05-12 05:00:00','2025-05-12 05:30:00','PAST'),
 ('WEB1','2025-05-13 04:00:00','2025-05-13 04:30:00','REMOTE');
INSERT INTO `BLOCK` VALUES ('BL1',TIMESTAMP(@day,'06:30:00'),TIMESTAMP(@day,'07:00:00'),'Training','D01','D01');
INSERT INTO APPOINTMENT VALUES
 ('BK1','2025-05-10','COMPLETED','2025-05-12 04:00:00',1500.00,'PKR','P01','P01','OLD1','R01'),
 ('BK2','2025-05-10','CONFIRMED',NULL,NULL,NULL,'P02','P02','OLD2',NULL),
 ('BK3','2025-05-10','CONFIRMED',NULL,0.00,'PKR','P01','P03','OLD3',NULL),
 ('BK4','2025-05-11','CONFIRMED',NULL,800.00,'PKR','P02','P02','WEB1',NULL);
INSERT INTO `CHANGE`(REQUEST_CODE,`ACTION`,REASON,REQUESTED_AT,DECISION,REQUESTER_CODE,ORIGINAL_REFERENCE)
 VALUES ('CH1','MOVE','Timing','2025-05-10 10:00:00','PENDING','P02','BK2');
INSERT INTO CHANGE_SLOT VALUES ('CH1','OLD3',NULL);
INSERT INTO NOTICE VALUES ('N01','CONFIRMED','2025-05-10',NULL,'Visit reserved','P01','BK1',NULL);
INSERT INTO CONSULTATION VALUES ('V1','2025-05-12 04:01:00','2025-05-12 04:20:00','Demo visit',
 'Example note','Initial demo plan',NULL,'PRIVATE','BK1','D01');
INSERT INTO CONSULTATION_SYMPTOM VALUES ('V1','Fictional symptom');
INSERT INTO DIAGNOSIS VALUES ('F1','Illustrative finding','2025-05-12 04:04:00','V1');
INSERT INTO PAYMENT VALUES ('RC1',500.00,'PKR','2025-05-12 04:21:00','CASH','BK1'),
 ('RC2',750.00,'PKR','2025-05-13 04:21:00','CASH','BK1');
INSERT INTO TEST_ORDER VALUES ('O1','Sample test','2025-05-12 04:10:00','REPORTED','V1');
INSERT INTO REPORT VALUES ('LAB1',1,1,'Example lab','Demo result','2025-05-14','2025-05-15','2025-05-16','O1');
INSERT INTO WARD VALUES ('W1','Main General','GENERAL','B01'),('ICU1','Main ICU','ICU','B01'),('W2','East General','GENERAL','B02');
INSERT INTO BED VALUES ('W1','04'),('W1','07'),('W1','08'),('ICU1','02'),('ICU1','03'),('W2','04');
COMMIT;

CALL publish_session('CAMPUS','D01','MAIN');
CALL publish_session('CLINIC','D01','PRIVATE');
CALL issue_rx('RX1','V1','D01',JSON_ARRAY(JSON_OBJECT('medicine','Sample only','dose','Demo','frequency','Demo','duration','Demo')));
CALL amend_visit('AM1','V1','D01','Clarified fictional note','Revised demo plan','F1','Clarified finding');
CALL admit_patient('R01','STAY1','P01','B01','MV1','W1','04','D01','2025-05-12 05:00:00');
CALL transfer_patient('R01','STAY1','MV2','ICU1','02','D01','2025-05-12 10:00:00');
CALL transfer_patient('R01','STAY1','MV3','W1','07','D01','2025-05-13 06:00:00');
CALL discharge_patient('R01','STAY1','D01','2025-05-14 05:00:00');
CALL admit_patient('R01','STAY2','P02','B01','MV4','ICU1','02','D01','2025-05-15 05:00:00');
CALL admit_patient('R01','STAY3','P03','B01','MV5','W1','04','D01','2025-05-15 06:00:00');
