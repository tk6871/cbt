/* 검사 검사 환경을 읽어 대응하는 파일을 동기화한다. */

// Bundled only by tests into ignored work/, never imported by production entries.
import * as cloud from '../src/cbt/cloudSync';
import { studyStore, db } from '../src/cbt/storage';
import * as recovery from '../src/cbt/syncRecovery';
Object.assign(window, { syncTest: { cloud, studyStore, db, recovery } });
