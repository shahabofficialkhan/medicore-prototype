import {test} from "node:test";
import assert from "node:assert/strict";
import {searchDoctors,demoDirectoryEnabled,confirmedReceipt} from "../lib/directory-search.ts";
test("name, specialty and area combine",()=>{assert.deepEqual(searchDoctors({doctorName:" AMINA ",area:"johar-town",specialty:"general-physician"}).map(d=>d.key),["amina"]);assert.equal(searchDoctors({doctorName:"amina",area:"dha"}).length,0);});
test("unsupported mode and invalid filters never broaden results",()=>{assert.equal(searchDoctors({mode:"online"}).length,0);assert.equal(searchDoctors({area:"invalid"}).length,0);assert.ok(searchDoctors({mode:"in-person"}).length>0);});
test("no implicit demo fallback",()=>{assert.equal(demoDirectoryEnabled({SWCARE_DB_DRIVER:"mysql"}),false);assert.equal(demoDirectoryEnabled({}),false);assert.equal(demoDirectoryEnabled({SWCARE_DB_DRIVER:"sqlite",NODE_ENV:"production"}),false);assert.equal(demoDirectoryEnabled({SWCARE_DB_DRIVER:"sqlite",NODE_ENV:"development"}),true);});
test("only confirmed booking with reference is accepted",()=>{assert.equal(confirmedReceipt({status:"pending",reference:"x"}),false);assert.equal(confirmedReceipt({status:"confirmed",reference:" "}),false);assert.equal(confirmedReceipt({status:"confirmed",reference:"ABC"}),true);});
