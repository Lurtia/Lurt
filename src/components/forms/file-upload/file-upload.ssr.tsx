import type { Fixtures } from '../../../test/ssr-fixtures';
import { Dropzone } from './dropzone';
import { FileRow } from './file-row';
import { FileRowList } from './file-row-list';
import { FileUpload } from './file-upload';
import { formatFileSize } from './files';

// New ones each time: a server and a browser never share a File.
const files = () => [
  new File(['report'], 'report.pdf', { type: 'application/pdf' }),
  new File(['photo'], 'photo.png', { type: 'image/png' }),
];

export const fixtures: Fixtures = {
  Dropzone: () => (
    <Dropzone
      name="files"
      multiple
      required
      accept=".pdf"
      description="PDF, up to 25 MB"
      defaultValue={files()}
    />
  ),
  FileRow: () => <FileRow name="report.pdf" size={1024} progress={40} onRemove={() => {}} />,
  FileRowList: () => (
    <FileRowList>
      <FileRow key="a" name="a.png" status="done" onRemove={() => {}} />
      <FileRow key="b" name="b.pdf" status="failed" onRetry={() => {}} />
    </FileRowList>
  ),
  FileUpload: () => <FileUpload name="files" multiple defaultValue={files()} />,
  formatFileSize: () => formatFileSize(2_500_000),
};
