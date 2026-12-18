
import { useRef } from "react";

function FileUpload({ selectedFile, onFileSelect }) {

  const fileInputRef = useRef(null);

  function validateFile(file) {
    if (!file) return;

    const fileName = file.name.toLowerCase();

    if (
      fileName.endsWith(".pdf") ||
      fileName.endsWith(".txt")
    ) {
      onFileSelect(file);
    } else {
      alert("Please upload only PDF or TXT files.");
    }
  }

  function handleFileChange(event) {
    const file = event.target.files[0];
    validateFile(file);
    event.target.value = "";
  }

  function handleDrop(event) {
    event.preventDefault();

    const file = event.dataTransfer.files[0];
    validateFile(file);
  }

  function removeFile() {
    onFileSelect(null);
  }

  return (
    <section className="upload-section">

      <div className="section-heading">
        <div>
          <h2>Upload Document</h2>
          <p>Upload your PDF or TXT document.</p>
        </div>

        <span className="step-number">01</span>
      </div>

      <div
        className="upload-area"
        onClick={() => fileInputRef.current.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
      >

        <div className="upload-icon">↑</div>

        <h3>Drag and drop your document here</h3>

        <p>Or choose a file from your computer</p>

        <button
          type="button"
          className="browse-button"
          onClick={(event) => {
            event.stopPropagation();
            fileInputRef.current.click();
          }}
        >
          Choose File
        </button>

        <span className="file-types">
          Supported formats: PDF, TXT
        </span>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt"
          hidden
          onChange={handleFileChange}
        />

      </div>

      {selectedFile && (

        <div className="selected-file">

          <div className="file-icon">📄</div>

          <div className="file-details">
            <h4>{selectedFile.name}</h4>

            <p>
              {(selectedFile.size / 1024).toFixed(2)} KB
            </p>
          </div>

          <button
            className="remove-button"
            onClick={removeFile}
            type="button"
          >
            Remove
          </button>

        </div>

      )}

    </section>
  );
}

export default FileUpload;
