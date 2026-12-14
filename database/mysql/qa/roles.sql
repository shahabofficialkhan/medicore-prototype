-- DBA template. Both tokens must be unique alphanumeric strings starting with a letter (no SQL wildcards).
-- Use a fresh prefix per install. Stop at the first error. Never reuse existing roles.
CREATE ROLE 'PREFIX_TOKEN_patient', 'PREFIX_TOKEN_doctor', 'PREFIX_TOKEN_desk',
            'PREFIX_TOKEN_admin', 'PREFIX_TOKEN_staff_auth', 'PREFIX_TOKEN_migration',
            'PREFIX_TOKEN_patient_provisioner';

-- Bootstrap DDL only. Trigger creation may require a separate DBA on binary-logged servers.
GRANT CREATE, ALTER, INDEX, REFERENCES, CREATE VIEW, SHOW VIEW, TRIGGER, CREATE ROUTINE,
      SELECT ON SCHEMA_TOKEN.* TO 'PREFIX_TOKEN_migration';

GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_patient_lookup_login TO 'PREFIX_TOKEN_patient';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_patient_open_session TO 'PREFIX_TOKEN_patient';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_patient_get_session TO 'PREFIX_TOKEN_patient';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_patient_revoke_session TO 'PREFIX_TOKEN_patient';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_patient_open_slots TO 'PREFIX_TOKEN_patient';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_patient_doctor_directory TO 'PREFIX_TOKEN_patient';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_patient_hospital_directory TO 'PREFIX_TOKEN_patient';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_patient_bookings TO 'PREFIX_TOKEN_patient';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.book_slot TO 'PREFIX_TOKEN_patient';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.request_change TO 'PREFIX_TOKEN_patient';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.resolve_change TO 'PREFIX_TOKEN_patient';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.released_visits TO 'PREFIX_TOKEN_patient';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_patient_provision_demo TO 'PREFIX_TOKEN_patient_provisioner';

GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.publish_session TO 'PREFIX_TOKEN_doctor';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.block_doctor TO 'PREFIX_TOKEN_doctor';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.start_visit TO 'PREFIX_TOKEN_doctor';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.complete_visit TO 'PREFIX_TOKEN_doctor';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.issue_rx TO 'PREFIX_TOKEN_doctor';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.amend_note TO 'PREFIX_TOKEN_doctor';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.amend_visit TO 'PREFIX_TOKEN_doctor';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.doctor_summary TO 'PREFIX_TOKEN_doctor';

GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.branch_stays TO 'PREFIX_TOKEN_desk';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.check_in TO 'PREFIX_TOKEN_desk';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.admit_patient TO 'PREFIX_TOKEN_desk';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.transfer_patient TO 'PREFIX_TOKEN_desk';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.discharge_patient TO 'PREFIX_TOKEN_desk';

GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.add_hospital_preference TO 'PREFIX_TOKEN_admin';
-- Intentionally no grants on record_receipt, helpers, raw clinical views or tables.
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.branch_beds TO 'PREFIX_TOKEN_desk','PREFIX_TOKEN_admin';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.branch_stays TO 'PREFIX_TOKEN_desk','PREFIX_TOKEN_admin';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.admit_patient TO 'PREFIX_TOKEN_desk','PREFIX_TOKEN_admin';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.transfer_patient TO 'PREFIX_TOKEN_desk','PREFIX_TOKEN_admin';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.discharge_patient TO 'PREFIX_TOKEN_desk','PREFIX_TOKEN_admin';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.hospital_overview TO 'PREFIX_TOKEN_admin';
-- Apply after staff_support.sql.
-- Only staff_auth may look up credential hashes or mint sessions.
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_staff_lookup_login TO 'PREFIX_TOKEN_staff_auth';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_staff_open_session TO 'PREFIX_TOKEN_staff_auth';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_staff_get_session TO 'PREFIX_TOKEN_doctor','PREFIX_TOKEN_desk','PREFIX_TOKEN_admin';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_staff_revoke_session TO 'PREFIX_TOKEN_doctor','PREFIX_TOKEN_desk','PREFIX_TOKEN_admin';
GRANT EXECUTE ON PROCEDURE SCHEMA_TOKEN.app_staff_queue TO 'PREFIX_TOKEN_doctor','PREFIX_TOKEN_desk','PREFIX_TOKEN_admin';
