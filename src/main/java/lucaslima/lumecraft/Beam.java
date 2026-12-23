package lucaslima.lumecraft;

import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.FloatBuffer;
import java.nio.IntBuffer;
import java.util.Scanner;
import net.minecraft.client.renderer.OpenGlHelper;
import net.minecraft.client.shader.Framebuffer;
import org.lwjgl.BufferUtils;
import static org.lwjgl.opengl.GL11.*;
import static org.lwjgl.opengl.GL12.GL_CLAMP_TO_EDGE;
import static org.lwjgl.opengl.GL13.*;
import static org.lwjgl.opengl.GL14.GL_DEPTH_COMPONENT24;
import static org.lwjgl.opengl.GL20.*;
import static org.lwjgl.opengl.GL30.GL_RGBA16F;

final class Beam {
    private final IntBuffer viewport=BufferUtils.createIntBuffer(16);
    private final FloatBuffer projection=BufferUtils.createFloatBuffer(16);
    private int program, scene, depth, width, height, format;
    private int sizeLoc, aimLoc, projLoc, radiusLoc, powerLoc, rangeLoc, fineLoc;
    private boolean coarse;

    private int compile(int type,String file) {
        InputStream in=Beam.class.getResourceAsStream("/assets/lumecraft/"+file);
        if(in==null) throw new IllegalStateException(file);
        int shader=glCreateShader(type);
        try(Scanner scanner=new Scanner(in,"UTF-8")) {
            glShaderSource(shader,scanner.useDelimiter("\\A").next());
        }
        glCompileShader(shader);
        if(glGetShaderi(shader,GL_COMPILE_STATUS)==GL_FALSE)
            throw new IllegalStateException(glGetShaderInfoLog(shader,4096));
        return shader;
    }
    private int location(String name) {return glGetUniformLocation(program,name);}
    private void init() {
        int vs=compile(GL_VERTEX_SHADER,"beam.vert"),fs=compile(GL_FRAGMENT_SHADER,"beam.frag");
        program=glCreateProgram();
        glAttachShader(program,vs); glAttachShader(program,fs);
        glLinkProgram(program);
        glDeleteShader(vs); glDeleteShader(fs);
        if(glGetProgrami(program,GL_LINK_STATUS)==GL_FALSE)
            throw new IllegalStateException(glGetProgramInfoLog(program,4096));
        glUseProgram(program);
        glUniform1i(location("scene"),0);
        glUniform1i(location("depthMap"),1);
        sizeLoc=location("resolution"); aimLoc=location("target"); projLoc=location("projection");
        radiusLoc=location("radius"); powerLoc=location("power"); rangeLoc=location("reach");
        fineLoc=location("fine");
        scene=glGenTextures(); depth=glGenTextures();
    }
    void refine(Framebuffer target) {
        if(coarse || !OpenGlHelper.isFramebufferEnabled()) return;
        int bound=glGetInteger(GL_TEXTURE_BINDING_2D);
        glBindTexture(GL_TEXTURE_2D,target.framebufferTexture);
        if(glGetTexLevelParameteri(GL_TEXTURE_2D,0,GL_TEXTURE_RED_SIZE)<16) {
            allocate(target,GL_RGBA16F);
            coarse=!copies();
            if(coarse) {
                glBindTexture(GL_TEXTURE_2D,target.framebufferTexture);
                allocate(target,GL_RGBA8);
            }
        }
        glBindTexture(GL_TEXTURE_2D,bound);
    }
    private boolean copies() {
        if(OpenGlHelper.glCheckFramebufferStatus(OpenGlHelper.GL_FRAMEBUFFER)!=OpenGlHelper.GL_FRAMEBUFFER_COMPLETE) return false;
        glGetError();
        int probe=glGenTextures();
        glBindTexture(GL_TEXTURE_2D,probe);
        glCopyTexImage2D(GL_TEXTURE_2D,0,GL_RGBA16F,0,0,1,1,0);
        boolean copied=glGetError()==GL_NO_ERROR;
        glDeleteTextures(probe);
        return copied;
    }
    private void allocate(Framebuffer target,int internal) {
        glTexImage2D(GL_TEXTURE_2D,0,internal,target.framebufferTextureWidth,target.framebufferTextureHeight,0,GL_RGBA,GL_UNSIGNED_BYTE,(ByteBuffer)null);
    }
    private void capture(int unit,int texture,int internal,boolean create,int w,int h) {
        glActiveTexture(unit);
        glBindTexture(GL_TEXTURE_2D,texture);
        int x=viewport.get(0), y=viewport.get(1);
        if(create) {
            glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MIN_FILTER,GL_NEAREST);
            glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MAG_FILTER,GL_NEAREST);
            glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_S,GL_CLAMP_TO_EDGE);
            glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_T,GL_CLAMP_TO_EDGE);
            glCopyTexImage2D(GL_TEXTURE_2D,0,internal,x,y,w,h,0);
        } else glCopyTexSubImage2D(GL_TEXTURE_2D,0,0,0,x,y,w,h);
    }
    void draw(Link.State s) {
        glGetInteger(GL_VIEWPORT,viewport);
        int w=viewport.get(2),h=viewport.get(3);
        if(w<2 || h<2) return;
        glGetFloat(GL_PROJECTION_MATRIX,projection);
        int old=glGetInteger(GL_CURRENT_PROGRAM), unit=glGetInteger(GL_ACTIVE_TEXTURE);
        int internal=glGetInteger(GL_RED_BITS)>8?GL_RGBA16F:GL_RGBA8;
        glPushAttrib(GL_ALL_ATTRIB_BITS);
        try {
            if(program==0) init();
            glUseProgram(program);
            boolean create=w!=width || h!=height || internal!=format;
            capture(GL_TEXTURE0,scene,internal,create,w,h);
            capture(GL_TEXTURE1,depth,GL_DEPTH_COMPONENT24,create,w,h);
            width=w; height=h; format=internal;
            glDisable(GL_BLEND); glDisable(GL_ALPHA_TEST); glDisable(GL_CULL_FACE);
            glDisable(GL_DEPTH_TEST); glDepthMask(false); glDisable(GL_LIGHTING);
            glDisable(GL_SCISSOR_TEST); glDisable(GL_STENCIL_TEST);
            glUniform2f(sizeLoc,w,h);
            glUniform2f(aimLoc,s.x,1-s.y);
            glUniform4f(projLoc,projection.get(0),projection.get(5),projection.get(10),projection.get(14));
            glUniform1f(radiusLoc,s.radius);
            glUniform1f(powerLoc,s.brightness);
            glUniform1f(rangeLoc,s.range);
            glUniform1f(fineLoc,internal==GL_RGBA16F?1f:0f);
            glBegin(GL_TRIANGLE_STRIP);
            glVertex2f(-1,-1); glVertex2f(1,-1);
            glVertex2f(-1,1); glVertex2f(1,1);
            glEnd();
        } finally {
            glUseProgram(old);
            glPopAttrib();
            glActiveTexture(unit);
        }
    }
    void mark() {
        glGetInteger(GL_VIEWPORT,viewport);
        glPushAttrib(GL_ALL_ATTRIB_BITS);
        glEnable(GL_SCISSOR_TEST);
        glColorMask(true,true,true,true);
        for(float x : new float[]{.04f,.96f}) for(float y : new float[]{.06f,.94f}) {
            square(x,y,.056f,0,0,0);
            square(x,y,.04f,.5f,0,.4625f);
        }
        glPopAttrib();
    }
    private void square(float x,float y,float side,float red,float green,float blue) {
        int w=viewport.get(2),h=viewport.get(3),size=Math.round(side*h);
        glScissor(viewport.get(0)+Math.round(x*w-size/2f),viewport.get(1)+Math.round(y*h-size/2f),size,size);
        glClearColor(red,green,blue,1);
        glClear(GL_COLOR_BUFFER_BIT);
    }
}
