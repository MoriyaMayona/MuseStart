# 演示视频

[原演示视频](demo/演示视频.mp4)，918316249字节，保持原始编码和内容，使用Git LFS。原日期早于当前3.8，展示历史设计，不声称是3.8新演示。

克隆后执行git lfs install和git lfs pull获取完整视频。未装LFS时看到的是指针文本，不能当作视频损坏。视频SHA256见demo/video.sha256.json；上传后额外核对LFS对象，普通Git提交成功不等于视频已上传。

使用LFS的限制依据：[GitHub大文件说明](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)、[Git LFS说明](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-git-large-file-storage)。
