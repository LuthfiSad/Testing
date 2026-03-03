import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Watermark } from '@hirohe/react-watermark';
import DynamicCustomModal from '@/components/organisms/modals/dynamic-custom-modal';
import { ButtonDefault } from '@/components/atoms/buttons/default';

const DocumentPreviewModal = ({ 
    show, 
    onHide, 
    title, 
    url, 
    fileName, // Add fileName parameter
    userName 
}) => {
    const [previewModal, setPreviewModal] = useState({ 
        open: false, 
        url: '', 
        blobUrl: '',
        title: '', 
        isDownloadFallback: false,
        isLoading: false,
        fileType: ''
    });

    // Sync dengan props
    useEffect(() => {
        setPreviewModal(prev => ({
            ...prev,
            open: show,
            url: url || '',
            title: title || ''
        }));

        if (show && url) {
            // Get file extension from fileName if provided, otherwise from URL
            const fileExtension = fileName ? 
                fileName.split('.').pop()?.toLowerCase() || '' :
                url.split('.').pop()?.toLowerCase() || '';
            setPreviewModal(prev => ({
                ...prev,
                fileType: fileExtension,
                blobUrl: '',
                isLoading: false,
                isDownloadFallback: false
            }));
            fetchFileAsBlob(url, fileExtension);
        }
    }, [show, url, title, fileName]);

    // Fetch file sebagai blob untuk bypass Content-Disposition header
    const fetchFileAsBlob = async (fileUrl, fileType) => {
        setPreviewModal(prev => ({ ...prev, isLoading: true }));
        
        try {
            const response = await fetch(fileUrl, {
                method: 'GET',
                headers: {
                    'Accept': '*/*'
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const blob = await response.blob();
            
            // Tentukan MIME type yang benar
            let mimeType = blob.type;
            if (!mimeType || mimeType === 'application/octet-stream') {
                // Set MIME type berdasarkan ekstensi file
                switch(fileType) {
                    case 'pdf':
                        mimeType = 'application/pdf';
                        break;
                    case 'jpg':
                    case 'jpeg':
                        mimeType = 'image/jpeg';
                        break;
                    case 'png':
                        mimeType = 'image/png';
                        break;
                    case 'doc':
                        mimeType = 'application/msword';
                        break;
                    case 'docx':
                        mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
                        break;
                    default:
                        mimeType = 'application/octet-stream';
                }
            }

            // Buat blob dengan MIME type yang benar
            const correctedBlob = new Blob([blob], { type: mimeType });
            const blobUrl = URL.createObjectURL(correctedBlob);

            setPreviewModal(prev => ({ 
                ...prev, 
                blobUrl: blobUrl,
                isLoading: false
            }));

        } catch (error) {
            console.error('Error fetching file:', error);
            setPreviewModal(prev => ({ 
                ...prev, 
                isLoading: false,
                isDownloadFallback: true
            }));
        }
    };

    // Cleanup blob URL ketika modal ditutup
    const handleModalClose = () => {
        if (previewModal.blobUrl) {
            URL.revokeObjectURL(previewModal.blobUrl);
        }
        setPreviewModal(prev => ({
            ...prev,
            open: false,
            url: '',
            blobUrl: '',
            title: '',
            isDownloadFallback: false,
            isLoading: false,
            fileType: ''
        }));
        onHide();
    };

    return (
        <DynamicCustomModal
            show={show}
            onHide={handleModalClose}
            title={title}
            buttons={[]}
        >
            <Watermark
                text={userName || 'User Name'}
                rotate={"30"}
                textSize="14"
                opacity={0.3}
                gutter="5"
            >
                <div className="w-full h-[70vh] flex flex-col justify-center items-center relative">
                    
                    {previewModal.isLoading && (
                        <div className="text-center">
                            <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                            <p className="text-gray-600">Memproses dokumen...</p>
                            <p className="text-sm text-gray-400">Tunggu sebentar</p>
                        </div>
                    )}

                    {!previewModal.isLoading && previewModal.blobUrl && !previewModal.isDownloadFallback && (
                        <>
                            {previewModal.fileType === 'pdf' ? (
                                <iframe
                                    src={`${previewModal.blobUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                                    width="100%"
                                    height="100%"
                                    style={{ border: 'none' }}
                                    title="Document Preview"
                                />
                            ) : ['jpg', 'jpeg', 'png', 'gif'].includes(previewModal.fileType) ? (
                                <Image
                                    src={previewModal.blobUrl}
                                    alt="Document Preview"
                                    fill
                                    style={{ objectFit: 'contain' }}
                                    unoptimized
                                />
                            ) : (
                                <div className="text-center">
                                    <div className="text-6xl mb-4">📄</div>
                                    <p className="text-gray-700 mb-2">File siap untuk diunduh</p>
                                    <p className="text-sm text-gray-500 mb-4">Tipe file: {previewModal.fileType.toUpperCase()}</p>
                                    <ButtonDefault
                                        model="fill"
                                        color="#00529C"
                                        className="px-6 py-3"
                                        onClick={() => {
                                            const a = document.createElement('a');
                                            a.href = previewModal.blobUrl;
                                            a.download = `document.${previewModal.fileType}`;
                                            document.body.appendChild(a);
                                            a.click();
                                            document.body.removeChild(a);
                                        }}
                                    >
                                        Download File
                                    </ButtonDefault>
                                </div>
                            )}
                        </>
                    )}

                    {!previewModal.isLoading && (previewModal.isDownloadFallback || !previewModal.blobUrl) && (
                        <div className="text-center">
                            <div className="text-6xl mb-4">⚠️</div>
                            <p className="text-gray-700 mb-2 font-medium">Tidak dapat memproses dokumen</p>
                            <p className="text-sm text-gray-500 mb-4">File akan dibuka di tab baru atau diunduh</p>
                            <div className="flex flex-col gap-3">
                                <ButtonDefault
                                    model="fill"
                                    color="#00529C"
                                    className="px-6 py-3"
                                    onClick={() => window.open(url, '_blank')}
                                >
                                    Buka File
                                </ButtonDefault>
                                <ButtonDefault
                                    model="outline"
                                    color="#084F8C"
                                    className="px-6 py-2"
                                    onClick={() => {
                                        setPreviewModal(prev => ({ ...prev, isDownloadFallback: false, isLoading: false }));
                                        fetchFileAsBlob(url, previewModal.fileType);
                                    }}
                                >
                                    Coba Lagi
                                </ButtonDefault>
                            </div>
                        </div>
                    )}
                </div>
            </Watermark>
        </DynamicCustomModal>
    );
};

export default DocumentPreviewModal;