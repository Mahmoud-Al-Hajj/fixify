import { observer } from 'mobx-react-lite';

import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Sheet } from '@/components/ui/Sheet';
import { intakeStore } from '@/stores/intake/IntakeStore';

// The composer's one photo button opens this choice, as M3's attach sheet, so
// the row keeps room for the text (and the mic, VN-C3a1).
export const PhotoSourceSheet = observer(function PhotoSourceSheet() {
  const store = intakeStore;
  return (
    <Sheet
      visible={store.isChoosingPhotoSource}
      onClose={() => store.closePhotoChooser()}
      title="Add photos">
      <ListGroup>
        <ListRow
          title="Take a photo"
          leadingIcon="camera-outline"
          accessibilityLabel="Take a photo"
          onPress={() => void store.addFromCamera()}
        />
        <ListRow
          title="Choose from gallery"
          leadingIcon="images-outline"
          accessibilityLabel="Choose from gallery"
          onPress={() => void store.addFromLibrary()}
        />
      </ListGroup>
    </Sheet>
  );
});
