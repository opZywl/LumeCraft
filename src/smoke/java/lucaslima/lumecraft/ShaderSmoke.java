package lucaslima.lumecraft;

import java.nio.ByteBuffer;
import org.lwjgl.BufferUtils;
import org.lwjgl.opengl.*;
import static org.lwjgl.opengl.GL11.*;

public final class ShaderSmoke {
    private static int red(int x,int y) {
        ByteBuffer pixel=BufferUtils.createByteBuffer(4);
        glReadPixels(x,y,1,1,GL_RGBA,GL_UNSIGNED_BYTE,pixel);
        return pixel.get(0)&255;
    }
    private static void check(boolean ok,String message) {
        if(!ok) throw new AssertionError(message);
    }
    private static void wall(float z) {
        glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);
        glBegin(GL_QUADS); glColor3f(.09f,.08f,.08f);
        glVertex3f(-100,-100,-z);glVertex3f(100,-100,-z);
        glVertex3f(100,100,-z);glVertex3f(-100,100,-z);
        glEnd();
    }
    public static void main(String[] args) throws Exception {
        Display.setDisplayMode(new DisplayMode(640,360));
        Display.setTitle("LumeCraft GLSL test");
        Display.create(new PixelFormat().withDepthBits(24));
        try {
            System.out.println(glGetString(GL_RENDERER)+" OpenGL "+glGetString(GL_VERSION));
            glEnable(GL_DEPTH_TEST);
            glMatrixMode(GL_PROJECTION);glLoadIdentity();glFrustum(-.09,.09,-.05,.05,.05,128);
            glMatrixMode(GL_MODELVIEW);
            Beam shader=new Beam();
            wall(6);
            int before=red(320,180);
            shader.draw(new Link.State("LC1 1 0.5 0.5 0.22 1.1 28 0"));
            int lit=red(320,180),outside=red(500,180);
            check(glGetError()==0,"GL error");
            check(glIsEnabled(GL_DEPTH_TEST) && glGetBoolean(GL_DEPTH_WRITEMASK),"GL state");
            check(lit>before+40 && outside==before,"Spotlight at center");
            wall(6);
            shader.draw(new Link.State("LC1 1 0.25 0.25 0.22 1 28 0"));
            check(red(160,270)>before+40 && red(320,180)==before,"Motion and Y axis");
            shader.mark();
            check(Math.abs(red(26,22)-128)<3 && Math.abs(red(614,338)-128)<3 && red(26,31)==0 && red(320,180)==before,"Markers");
            check(!glIsEnabled(GL_SCISSOR_TEST),"Scissor state");
            wall(45);
            shader.draw(new Link.State("LC1 1 0.5 0.5 0.22 1 28 0"));
            check(red(320,180)==before,"Occlusion by distance");
            check(glGetError()==0,"GL error on second frame");
            System.out.println("GLSL OK / before="+before+" lit="+lit+" outside="+outside);
        } finally {Display.destroy();}
    }
}
