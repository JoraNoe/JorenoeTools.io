using System.IO;
using System.Windows.Media;
using System.Windows.Media.Imaging;

namespace JorenoeTools.PublishManager.Services;

/// <summary>上传前压缩图片：限制最长边并重新编码；压缩后没变小就用原文件。</summary>
public static class ImageCompressor
{
    private const int MaxSide = 1920;
    private const int JpegQuality = 85;

    public static (byte[] Data, string Extension) Compress(string file)
    {
        var original = File.ReadAllBytes(file);
        var ext = Path.GetExtension(file).ToLowerInvariant();
        // GIF 可能是动图，WebP 本身已压缩且 WPF 不能编码，保持原样。
        if (ext is not (".png" or ".jpg" or ".jpeg")) return (original, ext);

        using var input = new MemoryStream(original);
        var frame = BitmapDecoder.Create(input, BitmapCreateOptions.PreservePixelFormat, BitmapCacheOption.OnLoad).Frames[0];

        BitmapSource image = frame;
        var scale = (double)MaxSide / Math.Max(frame.PixelWidth, frame.PixelHeight);
        if (scale < 1) image = new TransformedBitmap(image, new ScaleTransform(scale, scale));

        // 手机照片的方向记录在 EXIF 里，重新编码会丢失，所以先旋转像素。
        var angle = ReadOrientation(frame) switch { 3 => 180, 6 => 90, 8 => 270, _ => 0 };
        if (angle != 0) image = new TransformedBitmap(image, new RotateTransform(angle));

        var candidates = new List<(byte[] Data, string Extension)>();
        if (ext == ".png") candidates.Add((Encode(new PngBitmapEncoder(), image), ".png"));
        if (!HasTransparency(image))
            candidates.Add((Encode(new JpegBitmapEncoder { QualityLevel = JpegQuality }, image), ".jpg"));

        var best = candidates.MinBy(c => c.Data.Length);
        // 需要旋转的照片必须用处理后的版本。
        return angle != 0 || best.Data.Length < original.Length ? best : (original, ext);
    }

    private static byte[] Encode(BitmapEncoder encoder, BitmapSource image)
    {
        encoder.Frames.Add(BitmapFrame.Create(image));
        using var output = new MemoryStream();
        encoder.Save(output);
        return output.ToArray();
    }

    private static int ReadOrientation(BitmapFrame frame)
    {
        try
        {
            return frame.Metadata is BitmapMetadata m && m.GetQuery("/app1/ifd/{ushort=274}") is ushort o ? o : 1;
        }
        catch (NotSupportedException) { return 1; }
    }

    private static bool HasTransparency(BitmapSource image)
    {
        var bgra = new FormatConvertedBitmap(image, PixelFormats.Bgra32, null, 0);
        var row = new byte[bgra.PixelWidth * 4];
        for (var y = 0; y < bgra.PixelHeight; y++)
        {
            bgra.CopyPixels(new System.Windows.Int32Rect(0, y, bgra.PixelWidth, 1), row, row.Length, 0);
            for (var x = 3; x < row.Length; x += 4)
                if (row[x] < 255) return true;
        }
        return false;
    }
}
