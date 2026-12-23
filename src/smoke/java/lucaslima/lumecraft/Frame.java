package lucaslima.lumecraft;

import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.util.Map;
import java.util.TreeMap;
import javax.imageio.ImageIO;
import org.lwjgl.BufferUtils;
import static org.lwjgl.opengl.GL11.*;
import static org.lwjgl.opengl.GL13.*;
import static org.lwjgl.opengl.GL20.GL_CURRENT_PROGRAM;

final class Frame {
    private static final int[] SWITCHES = {
        GL_DEPTH_TEST, GL_BLEND, GL_ALPHA_TEST, GL_CULL_FACE, GL_LIGHTING, GL_FOG,
        GL_SCISSOR_TEST, GL_STENCIL_TEST, GL_TEXTURE_2D, GL_COLOR_MATERIAL
    };
    private static final int[] VALUES = {
        GL_CURRENT_PROGRAM, GL_ACTIVE_TEXTURE, GL_DEPTH_WRITEMASK, GL_DEPTH_FUNC, GL_BLEND_SRC,
        GL_BLEND_DST, GL_MATRIX_MODE, GL_SHADE_MODEL, GL_ATTRIB_STACK_DEPTH, GL_MODELVIEW_STACK_DEPTH
    };

    final int width, height;
    final int[] colors;
    final Map<String, Integer> state = new TreeMap<String, Integer>();

    Frame(int width, int height) {
        this.width = width;
        this.height = height;
        for (int key : SWITCHES) state.put("glEnable " + key, glIsEnabled(key) ? 1 : 0);
        for (int key : VALUES) state.put("glGet " + key, glGetInteger(key));
        int active = glGetInteger(GL_ACTIVE_TEXTURE);
        for (int unit = 0; unit < 3; unit++) {
            glActiveTexture(GL_TEXTURE0 + unit);
            state.put("textura " + unit, glGetInteger(GL_TEXTURE_BINDING_2D));
        }
        glActiveTexture(active);
        ByteBuffer data = BufferUtils.createByteBuffer(width * height * 4);
        glReadPixels(0, 0, width, height, GL_RGBA, GL_UNSIGNED_BYTE, data);
        colors = new int[width * height];
        for (int i = 0; i < colors.length; i++)
            colors[i] = (data.get(i * 4) & 255) << 16 | (data.get(i * 4 + 1) & 255) << 8 | data.get(i * 4 + 2) & 255;
    }

    int color(double x, double y) {
        int column = Math.min(width - 1, (int) (x * width));
        int row = Math.min(height - 1, (int) ((1 - y) * height));
        return colors[row * width + column];
    }

    static double luminance(int color) {
        return .2126 * (color >> 16) + .7152 * (color >> 8 & 255) + .0722 * (color & 255);
    }

    void save(File file) throws IOException {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < height; y++)
            image.setRGB(0, height - 1 - y, width, 1, colors, y * width, width);
        File folder = file.getParentFile();
        if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("Sem acesso a " + folder);
        ImageIO.write(image, "png", file);
    }
}
