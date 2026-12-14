# PILOT-001 로컬 작업 관리 CLI

Node.js 22 이상에서 설치 없이 실행합니다. 프로젝트 폴더에서 첫 인수로 데이터베이스 경로를 지정하세요. 상위 폴더는 미리 존재해야 합니다.

## 사용 예시

아직 없는 tasks.json으로 시작하는 예입니다.

```sh
node src/cli.mjs tasks.json list
# []
node src/cli.mjs tasks.json stats
# {"total":0,"pending":0,"completed":0}
node src/cli.mjs tasks.json add "  보고서 작성  "
# {"id":1,"title":"보고서 작성","done":false}
node src/cli.mjs tasks.json done 1
# {"id":1,"title":"보고서 작성","done":true}
node src/cli.mjs tasks.json stats
# {"total":1,"pending":0,"completed":1}
node src/cli.mjs tasks.json list
# [{"id":1,"title":"보고서 작성","done":true}]
```

공백이 있는 제목은 따옴표로 묶습니다. add는 양끝 공백을 제거하고 현재 최대 ID 다음 번호를 부여합니다. list는 ID 오름차순으로 출력합니다. stats는 정수 필드 total, pending, completed를 JSON 객체로 출력합니다. 데이터베이스 파일이 아직 없어도 stats는 0으로 채운 값을 반환합니다. 이미 완료한 ID에 done을 반복해도 결과는 같습니다.

성공하면 표준 출력에 JSON을 씁니다. 잘못된 명령이나 인수, 없는 ID, 손상된 데이터에는 표준 오류로 이유를 알리고 종료 코드 1을 반환합니다.

## 저장 및 API

데이터베이스는 UTF-8 JSON 배열입니다. 파일이 없으면 빈 목록으로 시작하고 첫 추가 시 생성합니다. 기존 빈 파일은 잘못된 JSON이므로 빈 목록을 직접 초기화하려면 []를 저장하세요. 같은 파일에 대한 쓰기는 한 번에 한 프로세스에서만 실행하세요.

src/tracker.mjs의 동기 함수 execute(args, dbPath)는 결과 객체 또는 배열을 반환하며 실패 시 Error를 던집니다.

```js
import { execute } from './src/tracker.mjs';
console.log(execute(['stats'], 'tasks.json'));
```

## 검증

```sh
node --test tests/acceptance.test.mjs
node --test tests/pilot-003.test.mjs
node verify.mjs
```
