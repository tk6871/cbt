/* 학습 앱의 컨트롤러와 React 렌더링을 연결한다. */

import { StudyEntrance } from '../react/StudyMotion';
import { StudyWorkspace } from '../react/StudyWorkspace';
import { useControllerView } from '../react/useControllerView';
import { createStudyController, type StudyController } from './studyController';
import { renderStudy } from './StudyView';
import type { Catalog } from './types';

function renderController(controller: StudyController) {
  return (
    <StudyWorkspace
      sessionKey={
        controller.model.session?.id ?? (controller.model.textbookReaderOpen ? 'book' : controller.model.view)
      }
    >
      <StudyEntrance enabled={Boolean(controller.model.viewTransitionName)}>
        {renderStudy(controller.model)}
      </StudyEntrance>
    </StudyWorkspace>
  );
}
export function StudyApp({ initialCatalogs }: { initialCatalogs: Catalog[] }) {
  return useControllerView(() => createStudyController(initialCatalogs), renderController);
}
